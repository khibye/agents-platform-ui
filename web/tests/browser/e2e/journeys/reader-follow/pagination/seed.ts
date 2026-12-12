import { execFileSync } from "node:child_process";
import path from "node:path";

export function seedMessages(thread: string, count = 60, sentAt?: number) {
  const directory = process.env.TACT_DATA_DIR;
  if (!directory?.includes("tact-e2e-"))
    throw new Error(
      "Pagination fixtures require the isolated acceptance database.",
    );
  execFileSync("python3", [
    "-c",
    `
import json,sqlite3,sys
with sqlite3.connect(sys.argv[1]) as db:
    run=db.execute('SELECT id FROM runs WHERE thread_id=? ORDER BY rowid DESC LIMIT 1',(sys.argv[2],)).fetchone()[0]
    sent_at=int(sys.argv[4]) if sys.argv[4] else None
    insert='INSERT INTO messages(id,run_id,role,content,result,decision,sent_at) VALUES(?,?,?,?,?,?,?)'
    for i in range(1,int(sys.argv[3])+1):
        db.execute(insert,(f'page-user-{sys.argv[2]}-{i}',run,'user',f'Paged request {i}',None,None,sent_at))
        text=(f'Paged answer {i}. '+ 'A useful retained detail. '*12)
        result=json.dumps({'sections':[{'order':1,'content':text,'evidences':[]}],'unresolved':[]})
        db.execute(insert,(f'page-answer-{sys.argv[2]}-{i}',run,'assistant',text,result,None,sent_at))
`,
    path.join(directory, "core.sqlite3"),
    thread,
    String(count),
    sentAt == null ? "" : String(sentAt),
  ]);
}
