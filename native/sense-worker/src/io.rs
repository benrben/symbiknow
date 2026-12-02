//! Length-prefixed JSON messages: 4-byte big-endian length, then a UTF-8 JSON body.
//! Mirrors `backend/symbiknow/senses/worker_io.py`.

use std::io::{Read, Write};

use anyhow::{bail, Context, Result};
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use serde_json::{json, Value};

/// Read exactly `size` bytes (pipes return short reads). Returns how many bytes arrived before EOF.
fn read_exact_or_eof<R: Read>(reader: &mut R, buf: &mut [u8]) -> Result<usize> {
    let mut got = 0;
    while got < buf.len() {
        match reader.read(&mut buf[got..]) {
            Ok(0) => break,
            Ok(n) => got += n,
            Err(err) if err.kind() == std::io::ErrorKind::Interrupted => continue,
            Err(err) => return Err(err).context("reading from sense worker pipe"),
        }
    }
    Ok(got)
}

/// The next message, or `None` when the parent closed the pipe between messages.
pub fn read_message<R: Read>(reader: &mut R) -> Result<Option<Value>> {
    let mut header = [0u8; 4];
    match read_exact_or_eof(reader, &mut header)? {
        0 => return Ok(None),
        4 => {}
        _ => bail!("sense worker pipe closed mid-header"),
    }
    let size = u32::from_be_bytes(header) as usize;
    let mut body = vec![0u8; size];
    if read_exact_or_eof(reader, &mut body)? != size {
        bail!("sense worker pipe closed mid-body");
    }
    serde_json::from_slice(&body).context("invalid JSON in sense worker message")
}

/// Write one framed message and flush.
pub fn write_message<W: Write>(writer: &mut W, payload: &Value) -> Result<()> {
    let body = serde_json::to_vec(payload).context("encoding reply")?;
    let size = u32::try_from(body.len()).context("reply larger than 4 GiB")?;
    writer.write_all(&size.to_be_bytes())?;
    writer.write_all(&body)?;
    writer.flush()?;
    Ok(())
}

/// Pack row-major float32 values like `pack_f32` in Python: little-endian bytes, base64.
pub fn pack_f32(values: &[f32], shape: &[usize]) -> Value {
    let mut bytes = Vec::with_capacity(values.len() * 4);
    for value in values {
        bytes.extend_from_slice(&value.to_le_bytes());
    }
    json!({
        "dtype": "f32",
        "shape": shape,
        "data": STANDARD.encode(bytes),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    #[test]
    fn round_trip() {
        let mut out = Vec::new();
        write_message(&mut out, &json!({"id": 1, "op": "ping"})).unwrap();
        let mut input = Cursor::new(out);
        let message = read_message(&mut input).unwrap().unwrap();
        assert_eq!(message["op"], "ping");
        assert!(read_message(&mut input).unwrap().is_none());
    }

    #[test]
    fn truncated_body_is_an_error() {
        let mut input = Cursor::new(vec![0, 0, 0, 10, b'{']);
        assert!(read_message(&mut input).is_err());
    }

    #[test]
    fn packs_little_endian() {
        let packed = pack_f32(&[1.0], &[1, 1]);
        assert_eq!(packed["data"], "AACAPw==");
        assert_eq!(packed["shape"], json!([1, 1]));
    }

    #[test]
    fn empty_pack_has_shape_zero() {
        let packed = pack_f32(&[], &[0]);
        assert_eq!(packed["shape"], json!([0]));
        assert_eq!(packed["data"], "");
    }
}
