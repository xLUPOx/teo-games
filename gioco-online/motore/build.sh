#!/bin/bash
# Two steps: a first build plays a few games to learn which parts run most, the second uses it. About 1 minute. "bash build.sh quick": one step, a little slower to play
D='-DPGR={"spawn_disc",&RULES.spawn_disc},{"spawn_chain",&RULES.spawn_chain},{"syn_each",&RULES.syn_each},{"vox_ctl",&RULES.vox_ctl},{"cmd_chain",&RULES.cmd_chain},{"draw_sgt",&RULES.draw_sgt},{"sup_nosyn",&RULES.sup_nosyn},{"surge_next",&RULES.surge_next},{"rout_rec",&RULES.rout_rec},{"sgt_out",&RULES.sgt_out},{"syn_gmove",&RULES.syn_gmove},{"syn_inst",&RULES.syn_inst},{"tyr_cmd",&RULES.tyr_cmd},{"cmd_back",&RULES.cmd_back},{"tyr_mass",&RULES.tyr_mass},{"nolm",&RULES.nolm},{"regrow",&RULES.regrow},{"all_gm",&RULES.all_gm},{"am_mass",&RULES.am_mass},{"am_cmd",&RULES.am_cmd},{"die8",&RULES.die8},'"$PGR2"
G="g++ -std=c++17 -O3 -march=native -flto -pthread"
if [ "$1" != quick ]; then rm -rf .prof; $G "$D" -fprofile-generate -fprofile-update=atomic -fprofile-dir=.prof -o ${OUT:-pg} pg.cpp 2>&1 | grep -E "error"; ./${OUT:-pg} set=am reps=1 seed=1 > /dev/null; U="-fprofile-use -fprofile-dir=.prof -fprofile-correction -Wno-missing-profile"; fi
$G "$D" $U -o ${OUT:-pg} pg.cpp 2>&1 | grep -E "error|profile" | head
rm -rf .prof
