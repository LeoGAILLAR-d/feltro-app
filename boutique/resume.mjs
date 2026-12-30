export default {
  async scheduled(evenement, env) {
    const rep = await fetch(`${env.SITE}/api/resume`, { method: 'POST', headers: { Authorization: `Bearer ${env.RESUME_SECRET}` } });
    if (!rep.ok) throw new Error(`résumé ${rep.status}`);
  },
};
