"""Sanitize already executed QA25 arena receipt. No re-run, no raw save/registry/image contents.
Usage: python aggregate_native.py local_transaction_directory output.json
"""
import json,hashlib,sys
from pathlib import Path
from collections import Counter
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def aggregate(root):
 a=root/'fresh-arena/arena-relatorio.json';t=root/'transaction-receipt-sanitized.json';p=root/'prefs-rollback-receipt-sanitized.json'
 arena=json.loads(a.read_text(encoding='utf-8-sig'));tx=json.loads(t.read_text());prefs=json.loads(p.read_text())
 tests=arena['provas'];fail=[x for x in tests if not x['ok']];categories=Counter(x['nome'].split(':')[0] for x in fail)
 assert len(tests)==173 and len(fail)==29 and arena['fim'] and tx['fresh_save_isolation_seen'] and tx['candidate_tag_seen']
 assert tx['rollback_verified'] and tx['created_assets_removed'] and tx['test_save_hashes_unchanged'] and tx['shared_save_hashes_unchanged'] and prefs['byte_original_equal']
 checks={k:len([x for x in tests if x['ok'] and x['nome'].startswith(k)]) for k in ['composto sólidos','composto assentos nativos','acesso e rotas aos assentos','alinhamento abertura e porta','botão: Estresse','escolhas sem iniciar estresse']}
 hashes={n:sha(root/'fresh-arena'/n) for n in ['06-910005.png','06-910105.png','07-composto-910006.png','07-composto-910106.png']}
 return {'schema':'player.qa25.native-runtime-negative/1','candidate_dll_sha256':tx['candidate_dll_sha'],'actual_unity_native_run':True,'arena_completed':True,'total_checks':len(tests),'passed':len(tests)-len(fail),'failed':len(fail),'failure_categories':categories,'reported_mod_errors':len(arena['erros']),'visible_objects_built':13,'visible_objects_requested':19,'missing_own_ids':[910014,910015,910016,910017,910018,910019],'native_limited_pass_counts':checks,'reload_failures':6,'external_cafe_reload_failures':2,'native_horn_choices_without_activation':[200,500],'fresh_arena_save_count':tx['isolated_arena_save_count'],'initial_game_test_scope':'construction only; not gameplay/full approval','native_captures_sha256':hashes,'parent_visual_review':'first open pot visible, repetitive wood texture obscures cabinet facades, three pots closed, stools tiny plain blocks. Native integration proven, kitchen not approved.','rollback':{'old_dll_verified':tx['rollback_verified'],'temporary_assets_removed':tx['created_assets_removed'],'test_saves_unchanged':tx['test_save_hashes_unchanged'],'shared_saves_unchanged':tx['shared_save_hashes_unchanged'],'product_pref_values_restored':prefs['original_values_restored'],'product_pref_values_removed':prefs['new_values_removed'],'product_pref_original_bytes_equal':prefs['byte_original_equal']},'native_run_elapsed_seconds':tx['elapsed_s'],'minimum_available_gib':tx['minimum_available_gib'],'process_exit':tx['exit_code'],'raw_arena_report_sha256':sha(a),'transaction_receipt_sha256':sha(t),'minimal_pref_rollback_receipt_sha256':sha(p),'overall_result':'REPROVADO','runtime_approved_items':0,'autonomous_generation':False,'neural_training':False}
if __name__=='__main__':
 Path(sys.argv[2]).write_text(json.dumps(aggregate(Path(sys.argv[1])),ensure_ascii=False,indent=2),encoding='utf8')
