function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildProposalHtml(data) {
  const goals = data.specificGoals.filter(g => g).map(g => `<li>${escapeHtml(g)}</li>`).join('');
  const innovations = data.innovations.filter(i => i.point).map((inn, i) => `
    <p><b>创新点${i + 1}：${escapeHtml(inn.point)}</b></p>
    <p style="margin-left:20px">对比分析：${escapeHtml(inn.analysis)}</p>
  `).join('');
  const scheduleRows = data.schedule.filter(s => s.time || s.task).map(s => `
    <tr><td style="border:1px solid #999;padding:6px">${escapeHtml(s.time)}</td><td style="border:1px solid #999;padding:6px">${escapeHtml(s.task)}</td></tr>
  `).join('');
  const memberRows = data.members.filter(m => m.name).map(m => `
    <tr><td style="border:1px solid #999;padding:6px">${escapeHtml(m.name)}</td><td style="border:1px solid #999;padding:6px">${escapeHtml(m.role)}</td><td style="border:1px solid #999;padding:6px">${escapeHtml(m.work)}</td></tr>
  `).join('');

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${escapeHtml(data.projectName)} - 申报书</title>
<!--[if gte mso 9]><xml>
<w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument>
</xml><![endif]-->
<style>
@page { size: A4; margin: 2.54cm; }
body { font-family: '宋体', SimSun, serif; font-size: 12pt; line-height: 1.75; }
h1 { font-size: 18pt; text-align: center; font-family: '黑体', SimHei, sans-serif; }
h2 { font-size: 14pt; font-family: '黑体', SimHei, sans-serif; margin-top: 16pt; }
table { border-collapse: collapse; width: 100%; }
th { background-color: #F5F5F5; border: 1px solid #999; padding: 6px; text-align: left; }
p { margin: 6pt 0; }
</style>
</head>
<body>
<h1>${escapeHtml(data.projectName) || '（未命名项目）'}</h1>
<p style="text-align:center;color:#666">参赛竞赛：${escapeHtml(data.competition)} ｜ 项目类型：${escapeHtml(data.projectType)} ｜ 申请经费：${escapeHtml(data.budget) || '未填'}元</p>

<h2>一、项目背景</h2>
<p><b>研究背景：</b>${escapeHtml(data.background)}</p>
<p><b>问题描述：</b>${escapeHtml(data.problem)}</p>
<p><b>研究意义：</b>${escapeHtml(data.significance)}</p>

<h2>二、研究目标</h2>
<p><b>总体目标：</b>${escapeHtml(data.overallGoal)}</p>
<p><b>具体目标：</b></p>
<ul>${goals}</ul>

<h2>三、创新点</h2>
${innovations}

<h2>四、研究方案</h2>
<p><b>技术路线：</b>${escapeHtml(data.techRoute)}</p>
<p><b>研究方法：</b>${escapeHtml(data.researchMethod)}</p>
<p><b>实施步骤：</b></p>
<pre style="white-space:pre-wrap;margin-left:20px">${escapeHtml(data.implSteps)}</pre>

<h2>五、预期成果</h2>
<p><b>成果形式：</b>${escapeHtml(data.outcomeForm)}</p>
<p><b>预期效果：</b>${escapeHtml(data.outcomeEffect)}</p>

<h2>六、进度安排</h2>
<table>
<thead><tr><th style="border:1px solid #999;padding:6px">时间</th><th style="border:1px solid #999;padding:6px">任务</th></tr></thead>
<tbody>${scheduleRows}</tbody>
</table>

<h2>七、团队信息</h2>
<table>
<thead><tr><th style="border:1px solid #999;padding:6px">姓名</th><th style="border:1px solid #999;padding:6px">角色</th><th style="border:1px solid #999;padding:6px">分工</th></tr></thead>
<tbody>${memberRows}</tbody>
</table>
<p style="margin-top:12pt"><b>指导老师：</b>${escapeHtml(data.advisor) || '未填'}</p>

<p style="text-align:center;margin-top:24pt;color:#999;font-size:10pt">由炬途·AI校园科创方案助手生成</p>
</body>
</html>`;
}

export function exportToWord(data) {
  const html = buildProposalHtml(data);
  const blob = new Blob(['\ufeff' + html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${data.projectName || '申报书'}_${new Date().toISOString().slice(0, 10)}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToPdf(data) {
  const html = buildProposalHtml(data);
  const win = window.open('', '_blank');
  if (!win) {
    return { success: false, error: '请允许弹出窗口以导出PDF' };
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 500);
  return { success: true };
}