cd /home/claude/beneath-notice
for mode in desk mob; do
for ch in basement wall living roof garage yard road park school; do
  if [ $mode = mob ]; then export MOB=1 W=844 H=390; else unset MOB; export W=1280 H=720; fi
  echo "== $mode $ch"
  NOTITLE=1 INIT='window.__NR=true;' timeout 400 node test/run.mjs hc_$ch 2>&1 | grep -E "^eval: \{|Error|error" | grep -v "GPU stall" | head -3
done; done
echo HCDONE
