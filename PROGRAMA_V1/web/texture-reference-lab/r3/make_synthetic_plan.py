from pathlib import Path
import json
b=Path(__file__).parent;q=b/'private'
p={"schema":"player-corridor-review-plan-v1","levels":{str(l):{"level":l,"reference_id":"synthetic-"+str(l),"choices":{}} for l in range(1,4)},"scope":"own scene fixture, not source reference","private_reference_images_embedded":False}
(q/'synthetic-plan.json').write_text(json.dumps(p),encoding='utf8')
