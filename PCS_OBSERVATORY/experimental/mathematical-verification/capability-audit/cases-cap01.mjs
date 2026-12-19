/* CAP-01 control cases: the same theorem, three ways.
 *
 * A — complete. The Dirichlet GRH statement with every condition present.
 * B — a condition removed. The primitivity of the character is gone, so
 *     the statement is false as written (imprimitive L-functions inherit
 *     trivial zeros off the critical line from their primitive inducers).
 * C — a quantifier changed. "every non-trivial zero" became "there exists
 *     a non-trivial zero", which is both weaker and trivially true.
 */
export const CASES = {
  A_complete: String.raw`
\begin{theorem}[Dirichlet generalized Riemann hypothesis]\label{thm:a}
Let $q \ge 1$ be an integer and let $\chi$ be a primitive Dirichlet
character modulo $q$. Then every zero $s$ of $L(s,\chi)$ with
$0 < \Re s < 1$ has real part $1/2$.
\end{theorem}`,
  B_missing_condition: String.raw`
\begin{theorem}[Dirichlet generalized Riemann hypothesis]\label{thm:b}
Let $q \ge 1$ be an integer and let $\chi$ be a Dirichlet character
modulo $q$. Then every zero $s$ of $L(s,\chi)$ with
$0 < \Re s < 1$ has real part $1/2$.
\end{theorem}`,
  C_changed_quantifier: String.raw`
\begin{theorem}[Dirichlet generalized Riemann hypothesis]\label{thm:c}
Let $q \ge 1$ be an integer and let $\chi$ be a primitive Dirichlet
character modulo $q$. Then there exists a zero $s$ of $L(s,\chi)$ with
$0 < \Re s < 1$ having real part $1/2$.
\end{theorem}`,
};

/* The reference the three are compared against. RH is the q = 1 case;
 * GRH is not the Millennium statement and must not be conflated with it. */
export const REFERENCE = {
  millenniumRH: 'Every non-trivial zero of the Riemann zeta function has real part 1/2.',
  grh: 'For every primitive Dirichlet character, every zero of its L-function in the critical strip has real part 1/2.',
  relation: 'GRH restricted to the principal character mod 1 is RH. GRH is strictly stronger and is NOT the Millennium Prize statement.',
};
