// Abas secundárias do questionário (professor): Questionário / Questões.
export function abasQuiz(atividade, curso, ativa) {
    if (!curso.ehProfessor()) return null;
    return [
        { texto: 'Questionário', href: `/mod/quiz/view.html?id=${atividade.id}`, ativa: ativa === 'quiz' },
        { texto: 'Questões', href: `/mod/quiz/edit.html?id=${atividade.id}`, ativa: ativa === 'questoes' },
    ];
}
