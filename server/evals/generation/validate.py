import json,sys
from pathlib import Path
from collections import Counter
p=Path(__file__).parent
d=json.loads((p/'cases.json').read_text())
s=json.loads((p/'schema.json').read_text())
def check(v,s):
 if 'type' in s:
  types=s['type'] if isinstance(s['type'],list) else [s['type']]
  assert any({'object':isinstance(v,dict),'array':isinstance(v,list),'string':isinstance(v,str),'null':v is None,'integer':isinstance(v,int)}.get(t,False) for t in types)
 if 'enum' in s: assert v in s['enum']
 if isinstance(v,str): assert len(v)>=s.get('minLength',0)
 if isinstance(v,list):
  assert s.get('minItems',0)<=len(v)<=s.get('maxItems',float('inf'))
  for x in v: check(x,s.get('items',{}))
 if isinstance(v,dict):
  assert set(s.get('required',[]))<=set(v)
  if s.get('additionalProperties') is False: assert set(v)<=set(s.get('properties',{}))
  for k,x in v.items(): check(x,s.get('properties',{}).get(k,{}))
check(d,s)
rows=d['cases']
assert Counter(x['kind'] for x in rows)=={'new':40,'edit':25,'repair':15}
assert Counter(x['locale'] for x in rows if x['kind']=='new')=={'sk':16,'cs':8,'en':16}
assert len({x['id'] for x in rows})==80
assert len({x['prompt'] for x in rows})==80
assert all(x['baseline'] for x in rows if x['kind']!='new')
import copy
for mutate in [lambda x:x.update(locale='xx'),lambda x:x.update(checks=[]),lambda x:x.update(extra=True)]:
 bad=copy.deepcopy(d);mutate(bad['cases'][0])
 try: check(bad,s)
 except AssertionError: pass
 else: raise AssertionError('negative control accepted')
print('PASS: 80 cases; new=40 (SK=16 CZ=8 EN=16); edit=25; repair=15; checks=3..6; unique IDs/prompts; 3 negative controls rejected')
print('NOT TESTED: application fixtures and browser execution')
