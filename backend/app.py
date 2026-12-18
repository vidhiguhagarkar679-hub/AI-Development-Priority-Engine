from flask import Flask, request, jsonify, session, send_from_directory
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from database import get_db, init_db
from datetime import datetime, date, timedelta
from pathlib import Path
import os, csv, io, re, json

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "prioritypilot-local-dev-secret-change-before-deploy")
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
CORS(app, supports_credentials=True)
UPLOAD_DIR = Path(__file__).with_name("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
init_db()

# A compact starter training set makes the ML pipeline demonstrable.
# Replace/expand it with labelled historical issue data for reliable production results.
try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import Pipeline
    TRAIN_X = [
        "application crash data loss security breach payment failure system unavailable",
        "critical production outage login broken database corruption",
        "urgent vulnerability exploit all customers cannot access service",
        "minor typo alignment color spacing documentation wording",
        "small visual improvement update label button padding",
        "low impact refactor code cleanup optional enhancement",
        "new feature dashboard export notifications user settings",
        "improve search add filter support usability",
        "performance slow report generation intermittent error",
        "bug affects several users checkout delayed",
        "critical api timeout blocks orders",
        "update help text and footer",
        "add sprint planning and workload view",
        "fix security permissions unauthorized access",
        "maintenance update dependencies and logs",
        "feature request bulk task assignment",
        "data sync failure many customers affected",
        "improve accessibility keyboard navigation"
    ]
    TRAIN_Y = ["High","High","High","Low","Low","Low","Medium","Medium","Medium","Medium","High","Low","Medium","High","Low","Medium","High","Medium"]
    ML_MODEL = Pipeline([("tfidf", TfidfVectorizer(ngram_range=(1,2), max_features=3000)), ("clf", LogisticRegression(max_iter=1000, class_weight="balanced"))])
    ML_MODEL.fit(TRAIN_X, TRAIN_Y)
except Exception:
    ML_MODEL = None

def now_iso():
    return datetime.utcnow().isoformat(timespec="seconds")

def current_user():
    user_id = session.get("user_id")
    if not user_id: return None
    db = get_db()
    row = db.execute("SELECT id,name,email,role,created_at FROM users WHERE id=?", (user_id,)).fetchone()
    db.close()
    return dict(row) if row else None

def login_required():
    user = current_user()
    if not user: return None, (jsonify({"error":"Please log in first."}),401)
    return user, None

def log_activity(db, user_id, task_id, action, details=""):
    db.execute("INSERT INTO activity_logs(user_id,task_id,action,details,created_at) VALUES(?,?,?,?,?)",
               (user_id, task_id, action, details, now_iso()))

def score_task(data):
    levels={"Low":1,"Medium":2,"High":3}
    severity=levels.get(data.get("severity"),2)
    impact=levels.get(data.get("impact"),2)
    effort=levels.get(data.get("effort"),2)
    affected=max(1,min(100000,int(data.get("affected_users") or 1)))
    # Transparent 0-100 structured score: severity, customer impact, reach, deadline and effort.
    score=(severity*10)+(impact*10)+(min(affected,1000)/1000*15)+((3-effort)*5)
    deadline=data.get("deadline")
    if deadline:
        try:
            days=(date.fromisoformat(deadline)-date.today()).days
            score += 20 if days < 0 else 15 if days <= 2 else 8 if days <= 7 else 0
        except ValueError: pass
    score=max(0,min(100,round(score)))
    text=" ".join([str(data.get("title","")),str(data.get("description",""))])
    if ML_MODEL:
        try:
            predicted=str(ML_MODEL.predict([text])[0])
            probabilities=ML_MODEL.predict_proba([text])[0]
            confidence=round(float(max(probabilities))*100)
            # Combine the text classifier with structured impact score.
            ml_weight={"Low":25,"Medium":55,"High":85}[predicted]
            score=round(score*.65+ml_weight*.35)
        except Exception:
            predicted="High" if score>=70 else "Medium" if score>=40 else "Low"
            confidence=60
    else:
        predicted="High" if score>=70 else "Medium" if score>=40 else "Low"
        confidence=55
    priority="High" if score>=70 else "Medium" if score>=40 else "Low"
    # Keep category aligned with combined score; ML prediction remains part of combined scoring.
    reasons=[]
    if severity==3: reasons.append("high severity")
    if impact==3: reasons.append("high customer impact")
    if affected>=100: reasons.append(f"{affected} affected users")
    if deadline:
        try:
            days=(date.fromisoformat(deadline)-date.today()).days
            if days<=2: reasons.append("deadline is very close or overdue")
        except ValueError: pass
    if not reasons: reasons.append("moderate task impact and urgency")
    return priority,score,confidence,"Priority is influenced by "+", ".join(reasons)+"."

@app.get("/api/health")
def health():
    return jsonify({"status":"ok","ml_available":ML_MODEL is not None,"message":"PriorityPilot API is running"})

@app.post("/api/register")
def register():
    data=request.get_json(silent=True) or {}
    name=(data.get("name") or "").strip(); email=(data.get("email") or "").strip().lower()
    password=data.get("password") or ""; role=data.get("role") or "Developer"
    if role not in {"Admin","Project Manager","Developer"}: role="Developer"
    if not name or not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$",email) or len(password)<6:
        return jsonify({"error":"Enter your name, a valid email and a password of at least 6 characters."}),400
    db=get_db()
    try:
        cur=db.execute("INSERT INTO users(name,email,password_hash,role,created_at) VALUES(?,?,?,?,?)",
                       (name,email,generate_password_hash(password),role,now_iso()))
        db.commit(); session["user_id"]=cur.lastrowid
        return jsonify({"user":current_user()}),201
    except Exception:
        return jsonify({"error":"An account with this email may already exist."}),409
    finally: db.close()

@app.post("/api/login")
def login():
    data=request.get_json(silent=True) or {}; email=(data.get("email") or "").strip().lower()
    db=get_db(); user=db.execute("SELECT * FROM users WHERE email=?",(email,)).fetchone(); db.close()
    if not user or not check_password_hash(user["password_hash"],data.get("password") or ""):
        return jsonify({"error":"Incorrect email or password."}),401
    session["user_id"]=user["id"]; return jsonify({"user":current_user()})

@app.post("/api/logout")
def logout():
    session.clear(); return jsonify({"message":"Logged out successfully."})

@app.get("/api/me")
def me(): return jsonify({"user":current_user()})

@app.put("/api/profile")
def update_profile():
    user,error=login_required()
    if error:return error
    d=request.get_json(silent=True) or {}; name=(d.get("name") or "").strip(); email=(d.get("email") or "").strip().lower()
    if not name or not email:return jsonify({"error":"Name and email are required."}),400
    db=get_db()
    try:
        db.execute("UPDATE users SET name=?,email=? WHERE id=?",(name,email,user["id"])); db.commit()
        row=db.execute("SELECT id,name,email,role,created_at FROM users WHERE id=?",(user["id"],)).fetchone()
        return jsonify({"message":"Profile updated.","user":dict(row)})
    except Exception as e:
        db.rollback(); return jsonify({"error":"This email may already be registered." if "UNIQUE" in str(e) else "Unable to update profile."}),409
    finally:db.close()

@app.put("/api/change-password")
def change_password():
    user,error=login_required()
    if error:return error
    d=request.get_json(silent=True) or {}; old=d.get("old_password") or ""; new=d.get("new_password") or ""
    if len(new)<6:return jsonify({"error":"New password must contain at least 6 characters."}),400
    db=get_db(); row=db.execute("SELECT password_hash FROM users WHERE id=?",(user["id"],)).fetchone()
    if not row or not check_password_hash(row["password_hash"],old):db.close(); return jsonify({"error":"Current password is incorrect."}),400
    db.execute("UPDATE users SET password_hash=? WHERE id=?",(generate_password_hash(new),user["id"])); db.commit(); db.close()
    return jsonify({"message":"Password changed successfully."})

def visible_task_clause(user):
    if user["role"] in {"Admin","Project Manager"}: return "1=1",()
    return "(t.user_id=? OR t.assigned_to=?)",(user["id"],user["id"])

def can_access_task(db, user, task_id):
    task = db.execute("SELECT user_id, assigned_to FROM tasks WHERE id=?", (task_id,)).fetchone()
    if not task:
        return False
    return user["role"] in {"Admin", "Project Manager"} or task["user_id"] == user["id"] or task["assigned_to"] == user["id"]

@app.get("/api/users")
def users():
    user,error=login_required()
    if error:return error
    db=get_db()
    rows=db.execute("SELECT id,name,email,role FROM users ORDER BY name").fetchall()
    db.close(); return jsonify({"users":[dict(r) for r in rows]})

@app.get("/api/tasks")
def get_tasks():
    user,error=login_required()
    if error:return error
    clause,params=visible_task_clause(user); db=get_db()
    rows=db.execute(f"""SELECT t.*,u.name AS assignee_name,creator.name AS creator_name
        FROM tasks t LEFT JOIN users u ON u.id=t.assigned_to
        LEFT JOIN users creator ON creator.id=t.user_id
        WHERE {clause} ORDER BY t.created_at DESC""",params).fetchall()
    db.close(); return jsonify({"tasks":[dict(r) for r in rows]})

@app.post("/api/tasks")
def create_task():
    user,error=login_required()
    if error:return error
    d=request.get_json(silent=True) or {}; title=(d.get("title") or "").strip()
    if not title:return jsonify({"error":"Task title is required."}),400
    for k in ("severity","impact","effort"):
        if d.get(k,"Medium") not in {"Low","Medium","High"}:return jsonify({"error":f"Invalid {k}."}),400
    assignee=d.get("assigned_to") or user["id"]
    db=get_db()
    if not db.execute("SELECT id FROM users WHERE id=?",(assignee,)).fetchone():db.close();return jsonify({"error":"Selected developer not found."}),400
    priority,score,confidence,explanation=score_task(d)
    cur=db.execute("""INSERT INTO tasks(user_id,title,description,severity,impact,deadline,effort,priority,score,status,created_at,
        assigned_to,affected_users,ai_confidence,ai_explanation,estimated_hours,actual_hours)
        VALUES(?,?,?,?,?,?,?,?,?,'Pending',?,?,?,?,?,?,?)""",
        (user["id"],title,d.get("description",""),d.get("severity","Medium"),d.get("impact","Medium"),d.get("deadline") or None,
         d.get("effort","Medium"),priority,score,now_iso(),assignee,max(1,int(d.get("affected_users") or 1)),
         confidence,explanation,float(d.get("estimated_hours") or 0),0))
    task_id=cur.lastrowid; log_activity(db,user["id"],task_id,"Created task",title); db.commit()
    task=db.execute("SELECT t.*,u.name AS assignee_name FROM tasks t LEFT JOIN users u ON u.id=t.assigned_to WHERE t.id=?",(task_id,)).fetchone()
    db.close(); return jsonify({"task":dict(task)}),201

@app.put("/api/tasks/<int:task_id>")
def update_task(task_id):
    user,error=login_required()
    if error:return error
    d=request.get_json(silent=True) or {}; db=get_db()
    row=db.execute("SELECT * FROM tasks WHERE id=?",(task_id,)).fetchone()
    if not row:db.close();return jsonify({"error":"Task not found."}),404
    if user["role"] not in {"Admin","Project Manager"} and row["user_id"]!=user["id"] and row["assigned_to"]!=user["id"]:
        db.close();return jsonify({"error":"You cannot update this task."}),403
    fields={k:d.get(k,row[k]) for k in ["title","description","severity","impact","deadline","effort","status","assigned_to","affected_users","estimated_hours","actual_hours"]}
    if fields["status"] not in {"Pending","In Progress","Completed"}:db.close();return jsonify({"error":"Invalid status."}),400
    if fields["severity"] not in {"Low","Medium","High"} or fields["impact"] not in {"Low","Medium","High"} or fields["effort"] not in {"Low","Medium","High"}:
        db.close();return jsonify({"error":"Invalid task level."}),400
    if "priority" in d and user["role"] not in {"Admin","Project Manager"}:db.close();return jsonify({"error":"Only managers can override AI priority."}),403
    if "priority" in d and d["priority"] not in {"High","Medium","Low"}:db.close();return jsonify({"error":"Invalid priority."}),400
    p,s,c,x=score_task(fields)
    if "priority" in d:p=d["priority"]
    db.execute("""UPDATE tasks SET title=?,description=?,severity=?,impact=?,deadline=?,effort=?,status=?,assigned_to=?,
        affected_users=?,estimated_hours=?,actual_hours=?,priority=?,score=?,ai_confidence=?,ai_explanation=? WHERE id=?""",
        (fields["title"],fields["description"],fields["severity"],fields["impact"],fields["deadline"] or None,fields["effort"],
         fields["status"],fields["assigned_to"] or user["id"],max(1,int(fields["affected_users"] or 1)),
         float(fields["estimated_hours"] or 0),float(fields["actual_hours"] or 0),p,s,c,x,task_id))
    log_activity(db,user["id"],task_id,"Updated task",d.get("activity_note") or "Task details updated")
    db.commit(); updated=db.execute("SELECT t.*,u.name AS assignee_name FROM tasks t LEFT JOIN users u ON u.id=t.assigned_to WHERE t.id=?",(task_id,)).fetchone()
    db.close();return jsonify({"task":dict(updated)})

@app.delete("/api/tasks/<int:task_id>")
def delete_task(task_id):
    user,error=login_required()
    if error:return error
    db=get_db(); row=db.execute("SELECT * FROM tasks WHERE id=?",(task_id,)).fetchone()
    if not row:db.close();return jsonify({"error":"Task not found."}),404
    if user["role"] not in {"Admin","Project Manager"} and row["user_id"]!=user["id"]:
        db.close();return jsonify({"error":"Only the task creator or a manager can delete it."}),403
    db.execute("DELETE FROM tasks WHERE id=?",(task_id,));log_activity(db,user["id"],task_id,"Deleted task",row["title"]);db.commit();db.close()
    return jsonify({"message":"Task deleted."})

@app.get("/api/dashboard")
def dashboard():
    user,error=login_required()
    if error:return error
    clause,params=visible_task_clause(user);db=get_db()
    rows=db.execute(f"SELECT t.priority,t.status FROM tasks t WHERE {clause}",params).fetchall();db.close()
    tasks=[dict(r) for r in rows]
    return jsonify({"total":len(tasks),"high":sum(t["priority"]=="High" for t in tasks),"medium":sum(t["priority"]=="Medium" for t in tasks),
        "low":sum(t["priority"]=="Low" for t in tasks),"completed":sum(t["status"]=="Completed" for t in tasks),
        "pending":sum(t["status"]!="Completed" for t in tasks),"in_progress":sum(t["status"]=="In Progress" for t in tasks)})

@app.get("/api/analytics")
def analytics():
    user,error=login_required()
    if error:return error
    clause,params=visible_task_clause(user);db=get_db()
    rows=db.execute(f"SELECT t.*,u.name AS assignee_name FROM tasks t LEFT JOIN users u ON u.id=t.assigned_to WHERE {clause}",params).fetchall()
    data=[dict(r) for r in rows]
    workload={}
    for t in data:
        n=t.get("assignee_name") or "Unassigned"; workload[n]=workload.get(n,0)+1
    db.close()
    return jsonify({"priority":[{"name":p,"value":sum(t["priority"]==p for t in data)} for p in ["High","Medium","Low"]],
        "status":[{"name":s,"value":sum(t["status"]==s for t in data)} for s in ["Pending","In Progress","Completed"]],
        "workload":[{"name":k,"value":v} for k,v in workload.items()],
        "completion_rate":round(sum(t["status"]=="Completed" for t in data)*100/len(data)) if data else 0,
        "average_score":round(sum(t["score"] for t in data)/len(data)) if data else 0})

@app.get("/api/notifications")
def notifications():
    user,error=login_required()
    if error:return error
    clause,params=visible_task_clause(user);db=get_db()
    rows=db.execute(f"SELECT t.* FROM tasks t WHERE {clause}",params).fetchall();db.close()
    items=[];today=date.today()
    for t in rows:
        if t["deadline"]:
            try:
                due=date.fromisoformat(t["deadline"]); days=(due-today).days
                if days<0 and t["status"]!="Completed":items.append({"type":"overdue","task_id":t["id"],"title":t["title"],"message":f"Overdue by {abs(days)} day(s)."})
                elif days<=2 and t["status"]!="Completed":items.append({"type":"deadline","task_id":t["id"],"title":t["title"],"message":"Deadline is approaching."})
            except ValueError:pass
        if t["priority"]=="High" and t["status"]!="Completed":items.append({"type":"high","task_id":t["id"],"title":t["title"],"message":"High-priority task needs attention."})
    return jsonify({"notifications":items})

@app.get("/api/tasks/<int:task_id>/comments")
def get_comments(task_id):
    user,error=login_required()
    if error:return error
    db=get_db();task=db.execute("SELECT * FROM tasks WHERE id=?",(task_id,)).fetchone()
    if not task:db.close();return jsonify({"error":"Task not found."}),404
    if not can_access_task(db,user,task_id):db.close();return jsonify({"error":"You cannot access this task."}),403
    rows=db.execute("SELECT c.*,u.name FROM comments c JOIN users u ON u.id=c.user_id WHERE c.task_id=? ORDER BY c.created_at",(task_id,)).fetchall()
    db.close();return jsonify({"comments":[dict(r) for r in rows]})

@app.post("/api/tasks/<int:task_id>/comments")
def add_comment(task_id):
    user,error=login_required()
    if error:return error
    body=(request.get_json(silent=True) or {}).get("body","").strip()
    if not body:return jsonify({"error":"Comment cannot be empty."}),400
    db=get_db()
    if not can_access_task(db,user,task_id):db.close();return jsonify({"error":"You cannot access this task."}),403
    cur=db.execute("INSERT INTO comments(task_id,user_id,body,created_at) VALUES(?,?,?,?)",(task_id,user["id"],body,now_iso()))
    log_activity(db,user["id"],task_id,"Added comment",body[:120]);db.commit()
    row=db.execute("SELECT c.*,u.name FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?",(cur.lastrowid,)).fetchone()
    db.close();return jsonify({"comment":dict(row)}),201

@app.get("/api/activity")
def activity():
    user,error=login_required()
    if error:return error
    clause,params=visible_task_clause(user);db=get_db()
    rows=db.execute(f"""SELECT a.*,u.name,t.title AS task_title FROM activity_logs a
        LEFT JOIN users u ON u.id=a.user_id LEFT JOIN tasks t ON t.id=a.task_id
        WHERE a.task_id IS NULL OR a.task_id IN (SELECT t.id FROM tasks t WHERE {clause})
        ORDER BY a.created_at DESC LIMIT 100""",params).fetchall()
    db.close();return jsonify({"activity":[dict(r) for r in rows]})

@app.post("/api/duplicates")
def duplicates():
    user,error=login_required()
    if error:return error
    d=request.get_json(silent=True) or {}; text=(d.get("title","")+" "+d.get("description","")).strip()
    clause,params=visible_task_clause(user);db=get_db();rows=db.execute(f"SELECT t.id,t.title,t.description FROM tasks t WHERE {clause}",params).fetchall();db.close()
    matches=[]
    try:
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity
        docs=[text]+[(r["title"]+" "+(r["description"] or "")) for r in rows]
        if len(docs)>1:
            mat=TfidfVectorizer().fit_transform(docs);scores=cosine_similarity(mat[0:1],mat[1:]).flatten()
            for r,score in sorted(zip(rows,scores),key=lambda x:x[1],reverse=True):
                if score>=0.18:matches.append({"id":r["id"],"title":r["title"],"similarity":round(float(score)*100)})
    except Exception:pass
    return jsonify({"matches":matches[:5]})

@app.get("/api/sprints")
def get_sprints():
    user,error=login_required()
    if error:return error
    db=get_db();rows=db.execute("SELECT * FROM sprints WHERE user_id=? ORDER BY start_date DESC",(user["id"],)).fetchall();db.close()
    return jsonify({"sprints":[dict(r) for r in rows]})

@app.post("/api/sprints")
def create_sprint():
    user,error=login_required()
    if error:return error
    d=request.get_json(silent=True) or {};name=(d.get("name") or "").strip()
    if not name:return jsonify({"error":"Sprint name is required."}),400
    db=get_db();cur=db.execute("INSERT INTO sprints(user_id,name,start_date,end_date,created_at) VALUES(?,?,?,?,?)",
        (user["id"],name,d.get("start_date") or None,d.get("end_date") or None,now_iso()))
    sid=cur.lastrowid
    for tid in d.get("task_ids",[]):db.execute("INSERT OR IGNORE INTO sprint_tasks(sprint_id,task_id) VALUES(?,?)",(sid,tid))
    db.commit();row=db.execute("SELECT * FROM sprints WHERE id=?",(sid,)).fetchone();db.close()
    return jsonify({"sprint":dict(row)}),201

@app.get("/api/sprints/recommendations")
def sprint_recommendations():
    user,error=login_required()
    if error:return error
    clause,params=visible_task_clause(user);db=get_db()
    rows=db.execute(f"SELECT t.* FROM tasks t WHERE {clause} AND t.status!='Completed' ORDER BY t.score DESC LIMIT 20",params).fetchall();db.close()
    return jsonify({"recommendations":[dict(r) for r in rows]})

@app.get("/api/reports.csv")
def report_csv():
    user,error=login_required()
    if error:return error
    clause,params=visible_task_clause(user);db=get_db()
    rows=db.execute(f"SELECT t.id,t.title,t.description,t.priority,t.score,t.status,t.severity,t.impact,t.effort,t.deadline,t.estimated_hours,t.actual_hours,u.name AS assignee FROM tasks t LEFT JOIN users u ON u.id=t.assigned_to WHERE {clause}",params).fetchall();db.close()
    output=io.StringIO();writer=csv.writer(output);writer.writerow(rows[0].keys() if rows else ["id","title","description","priority","score","status","severity","impact","effort","deadline","estimated_hours","actual_hours","assignee"])
    for r in rows:writer.writerow(list(r))
    from flask import Response
    return Response(output.getvalue(),mimetype="text/csv",headers={"Content-Disposition":"attachment; filename=prioritypilot-tasks.csv"})

@app.post("/api/tasks/<int:task_id>/attachments")
def upload_attachment(task_id):
    user,error=login_required()
    if error:return error
    d=request.get_json(silent=True) or {};filename=secure_filename(d.get("filename",""))
    content=d.get("data","")
    if not filename or not content.startswith("data:"):return jsonify({"error":"Invalid attachment."}),400
    import base64
    try:
        raw=base64.b64decode(content.split(",",1)[1],validate=True)
        if len(raw)>5*1024*1024:return jsonify({"error":"Attachment must be under 5 MB."}),400
    except Exception:return jsonify({"error":"Invalid file data."}),400
    db=get_db();task=db.execute("SELECT id FROM tasks WHERE id=?",(task_id,)).fetchone()
    if not task:db.close();return jsonify({"error":"Task not found."}),404
    if not can_access_task(db,user,task_id):db.close();return jsonify({"error":"You cannot access this task."}),403
    stored=f"{task_id}_{int(datetime.utcnow().timestamp())}_{filename}"
    (UPLOAD_DIR/stored).write_bytes(raw)
    cur=db.execute("INSERT INTO attachments(task_id,user_id,filename,stored_name,created_at) VALUES(?,?,?,?,?)",(task_id,user["id"],filename,stored,now_iso()))
    db.commit();row=db.execute("SELECT * FROM attachments WHERE id=?",(cur.lastrowid,)).fetchone();db.close()
    return jsonify({"attachment":dict(row)}),201

@app.get("/api/tasks/<int:task_id>/attachments")
def get_attachments(task_id):
    user,error=login_required()
    if error:return error
    db=get_db()
    if not can_access_task(db,user,task_id):db.close();return jsonify({"error":"You cannot access this task."}),403
    rows=db.execute("SELECT id,filename,created_at FROM attachments WHERE task_id=?",(task_id,)).fetchall();db.close()
    return jsonify({"attachments":[dict(r) for r in rows]})

@app.get("/api/attachments/<int:attachment_id>")
def download_attachment(attachment_id):
    user,error=login_required()
    if error:return error
    db=get_db();row=db.execute("SELECT * FROM attachments WHERE id=?",(attachment_id,)).fetchone()
    if not row:db.close();return jsonify({"error":"Attachment not found."}),404
    if not can_access_task(db,user,row["task_id"]):db.close();return jsonify({"error":"You cannot access this attachment."}),403
    db.close()
    return send_from_directory(UPLOAD_DIR,row["stored_name"],as_attachment=True,download_name=row["filename"])

if __name__=="__main__":app.run(debug=True,port=5000)
