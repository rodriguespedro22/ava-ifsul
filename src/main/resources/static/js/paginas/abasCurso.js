// Abas secundárias do curso (Curso / Participantes / Notas / Mais), compartilhadas pelas páginas do curso.
export function abasCurso(cursoId, ativa) {
    return [
        { texto: 'Curso', href: `/course/view.html?id=${cursoId}`, ativa: ativa === 'curso' },
        { texto: 'Participantes', href: `/user/index.html?id=${cursoId}`, ativa: ativa === 'participantes' },
        { texto: 'Notas', href: `/grade/report.html?id=${cursoId}`, ativa: ativa === 'notas' },
    ];
}

export function trilhaCurso(curso, ...extras) {
    const base = (curso.trilha ?? []).map((t) => ({ texto: t, href: '/my/courses.html' }));
    return extras.length ? [...base, { texto: curso.nomeBreve, href: `/course/view.html?id=${curso.id}` }, ...extras] : base;
}
