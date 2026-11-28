// Test entry: renders WrittenBy to static markup so a unit test can read it.
import { renderToStaticMarkup } from "react-dom/server";
import { WrittenBy } from "./WrittenBy";
export const render = (record: unknown) => renderToStaticMarkup(<WrittenBy record={record} />);
