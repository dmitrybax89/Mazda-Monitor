#!/bin/sh
here=$(dirname "$(readlink -f "$0")") || exit 1
. "$here/../../lib/gui-extension.sh" || exit 1
mzd_gui_reset "$@"
