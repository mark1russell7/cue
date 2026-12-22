---
"@mark1russell7/cue": patch
---

The CLI writes its output with the printer of `@mark1russell7/text`, which is the first dependency of the package. The text, the streams and the exit codes are the same. A token in the error text of `cue` now has a mark in its place.
