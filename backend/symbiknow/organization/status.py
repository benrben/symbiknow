"""One organization status: nothing is organized automatically any more.

Automatic (hosted-model) organization is gone, so a document is either placed by hand or not placed. Earlier versions
stored a status for every document, including failure and waiting states that no longer mean anything. Every read maps
those stale values to NOT_EVALUATED; stored folders, groups and links are untouched.

  "evaluated"                          kept: the document still carries a folder, groups or links saved earlier
  anything else (pending, failed,      NOT_EVALUATED: not automatically organized
  organization_failed, reset_pending,
  reset_failed, reset_skipped, not_evaluated, completed, ...)
"""

NOT_EVALUATED = "not_evaluated"
EVALUATED = "evaluated"


def normalize(value):
    return EVALUATED if value == EVALUATED else NOT_EVALUATED
