#!/bin/sh
# PROTOTYP. Jediný príkaz, ktorý smie spustiť nasadzovací SSH kľúč (authorized_keys: restrict,command="…").
# Iba prijme súbory vydania do priečinka. Nič neoveruje ani nespúšťa; rozhoduje brána, ktorú spúšťa root.
#   put <súbor>   obsah zo vstupu      submit   vydanie je celé
set -eu
umask 027
PATH=/usr/bin:/bin
SPOOL=/var/spool/vorkei-release
deny() { echo "STOP: $1" >&2; exit 3; }

# Porovnáva sa celý text príkazu, nič sa z neho nevyhodnocuje.
case "${SSH_ORIGINAL_COMMAND:-}" in
  'put release.json' | 'put approval.json' | 'put approval.json.sig') limit=1048576 ;;
  'put api.tar' | 'put runner.tar' | 'put worker.tar') limit=2147483648 ;;
  submit) : > "$SPOOL/ready"; echo prijaté; exit 0 ;;
  *) deny 'nepovolený príkaz' ;;
esac
name=${SSH_ORIGINAL_COMMAND#put }
part=$(mktemp "$SPOOL/.part.XXXXXX")
trap 'rm -f "$part"' EXIT
head -c "$((limit + 1))" > "$part"
[ "$(wc -c < "$part")" -le "$limit" ] || deny 'súbor je príliš veľký'
mv -f "$part" "$SPOOL/$name"
echo "prijaté $name"
