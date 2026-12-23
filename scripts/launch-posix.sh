#!/bin/sh
set -eu
export NODE_USE_ENV_PROXY=1
export NO_PROXY="localhost,127.0.0.1${NO_PROXY:+,$NO_PROXY}"
CDPATH='' cd -P "$(dirname "$0")/Koma Stage"
exec ./runtime/node ./stage/scripts/launch.mjs "$@"
