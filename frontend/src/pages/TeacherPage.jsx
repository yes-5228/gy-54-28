import { History, Save, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api/client";
import GradeTable from "../components/GradeTable";
import Notice from "../components/Notice";

const initialForm = {
  studentNo: "",
  studentName: "",
  major: "",
  className: "",
  courseCode: "",
  courseName: "",
  credit: 3,
  score: 85,
  semester: "2025-2026-2",
  teacher: "",
};

export default function TeacherPage() {
  const [form, setForm] = useState(initialForm);
  const [grades, setGrades] = useState([]);
  const [logs, setLogs] = useState([]);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showLogDialog, setShowLogDialog] = useState(false);
  const [editingGrade, setEditingGrade] = useState(null);
  const [newScore, setNewScore] = useState("");
  const [reason, setReason] = useState("");
  const [operator, setOperator] = useState("");

  const loadGrades = async () => {
    setGrades(await api.listGrades());
  };

  const loadLogs = async () => {
    setLogs(await api.listGradeLogs());
  };

  useEffect(() => {
    loadGrades().catch((error) => setNotice({ type: "error", message: error.message }));
    loadLogs().catch((error) => setNotice({ type: "error", message: error.message }));
  }, []);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.createGrade(form);
      setNotice({ type: "success", message: "成绩已录入" });
      setForm({ ...initialForm, teacher: form.teacher, semester: form.semester });
      await loadGrades();
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setSaving(false);
    }
  };

  const openScoreDialog = (grade) => {
    setEditingGrade(grade);
    setNewScore(String(grade.score));
    setReason("");
    setOperator(form.teacher || "");
    setShowLogDialog(true);
  };

  const confirmScoreChange = async () => {
    if (!editingGrade) return;
    const score = Number(newScore);
    if (isNaN(score) || score < 0 || score > 100) {
      setNotice({ type: "error", message: "请输入有效的成绩（0-100）" });
      return;
    }
    if (score === editingGrade.score) {
      setShowLogDialog(false);
      return;
    }
    try {
      const updated = await api.updateGrade(editingGrade.id, {
        score,
        reason,
        operator: operator || form.teacher,
      });
      setGrades((items) => items.map((item) => (item.id === editingGrade.id ? updated : item)));
      setNotice({ type: "success", message: "成绩已修改" });
      setShowLogDialog(false);
      await loadLogs();
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    }
  };

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>教师成绩录入</h1>
          <p>录入课程成绩，系统自动换算等级与绩点。</p>
        </div>
      </header>

      <Notice notice={notice} />

      <div className="split-grid">
        <form className="panel form-grid" onSubmit={submit}>
          <label>
            学号
            <input value={form.studentNo} onChange={(event) => updateField("studentNo", event.target.value)} required />
          </label>
          <label>
            姓名
            <input value={form.studentName} onChange={(event) => updateField("studentName", event.target.value)} required />
          </label>
          <label>
            专业
            <input value={form.major} onChange={(event) => updateField("major", event.target.value)} />
          </label>
          <label>
            班级
            <input value={form.className} onChange={(event) => updateField("className", event.target.value)} />
          </label>
          <label>
            课程代码
            <input value={form.courseCode} onChange={(event) => updateField("courseCode", event.target.value)} required />
          </label>
          <label>
            课程名称
            <input value={form.courseName} onChange={(event) => updateField("courseName", event.target.value)} required />
          </label>
          <label>
            学分
            <input min="0.5" step="0.5" type="number" value={form.credit} onChange={(event) => updateField("credit", event.target.value)} required />
          </label>
          <label>
            成绩
            <input min="0" max="100" type="number" value={form.score} onChange={(event) => updateField("score", event.target.value)} required />
          </label>
          <label>
            学期
            <input value={form.semester} onChange={(event) => updateField("semester", event.target.value)} required />
          </label>
          <label>
            任课教师
            <input value={form.teacher} onChange={(event) => updateField("teacher", event.target.value)} required />
          </label>
          <button className="primary-action" disabled={saving} type="submit">
            <Save size={18} />
            {saving ? "保存中" : "保存成绩"}
          </button>
        </form>

        <div className="panel">
          <div className="panel-head">
            <h2>最近成绩</h2>
          </div>
          <GradeTable
            grades={grades}
            onScoreChange={openScoreDialog}
          />
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>
            <History size={18} style={{ marginRight: 8, verticalAlign: "middle" }} />
            成绩修改日志
          </h2>
        </div>
        {!logs.length ? (
          <div className="empty">暂无修改记录</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>学号</th>
                  <th>姓名</th>
                  <th>课程</th>
                  <th>改前分数</th>
                  <th>改后分数</th>
                  <th>原因</th>
                  <th>操作人</th>
                  <th>时间</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.studentNo}</td>
                    <td>{log.studentName}</td>
                    <td>
                      <strong>{log.courseName}</strong>
                      <span>{log.courseCode}</span>
                    </td>
                    <td>{log.oldScore}</td>
                    <td>{log.newScore}</td>
                    <td>{log.reason || <span className="muted">无</span>}</td>
                    <td>{log.operator || <span className="muted">未知</span>}</td>
                    <td>{new Date(log.createdAt).toLocaleString("zh-CN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showLogDialog && editingGrade && (
        <div className="dialog-overlay" onClick={() => setShowLogDialog(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-head">
              <h3>修改成绩</h3>
              <button className="dialog-close" onClick={() => setShowLogDialog(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="dialog-body">
              <p>
                学生：<strong>{editingGrade.student.name}</strong>
              </p>
              <p>
                课程：<strong>{editingGrade.courseName}</strong>
              </p>
              <p>
                当前成绩：<strong>{editingGrade.score}</strong>
              </p>
              <div className="form-grid" style={{ marginTop: 16 }}>
                <label>
                  新成绩
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={newScore}
                    onChange={(e) => setNewScore(e.target.value)}
                  />
                </label>
                <label>
                  操作人
                  <input value={operator} onChange={(e) => setOperator(e.target.value)} placeholder={form.teacher} />
                </label>
                <label style={{ gridColumn: "1 / -1" }}>
                  修改原因
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="请输入修改原因..."
                    rows={3}
                  />
                </label>
              </div>
            </div>
            <div className="dialog-actions">
              <button className="secondary-action" onClick={() => setShowLogDialog(false)}>
                取消
              </button>
              <button className="primary-action" onClick={confirmScoreChange}>
                确认修改
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
