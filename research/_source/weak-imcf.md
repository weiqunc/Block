## Overview

<!--
選一個能讓讀者理解 inverse mean curvature flow 或 prescribed weak flow 的例子。你想先講 regularity，還是先問 approximation 能否回到指定的 flow？
-->

Under inverse mean curvature flow, a round sphere expands faster as it gets larger. Its mean curvature decreases, and its outward speed is the reciprocal of that curvature. A weak flow can also jump across an entire region. If we record the time at which the flow reaches each point, that jump appears as a plateau in the arrival-time function.

Moser constructed weak flows by taking logarithmic transforms of positive $p$-harmonic functions and letting $p$ approach $1$. The question Chun-Kai Lien and I study is whether this procedure can recover a particular weak flow that we already know. On a smooth domain inside the flow region, we use the boundary arrival times of the prescribed solution $u$ to set the Dirichlet data $e^{-u/(p-1)}$ for the $p$-harmonic functions.

The approximation also lets us study the regularity of the arrival-time function. If $u$ is locally bounded, belongs locally to $BV$, and satisfies the calibration equations, then it has a locally Lipschitz representative and the singular part of its distributional derivative vanishes. The plateaus that encode jumps are compatible with this regularity.

On a fixed smooth domain with boundary values taken from a calibrated Lipschitz solution, the transformed functions converge uniformly to the prescribed flow. Both the uniform error and the absolute difference between the total variations are bounded by a constant times $(p-1)^{1/3}$. Together these estimates give strict convergence in $BV$.

### Moser's transform

For $p>1$, the $p$-Laplacian is $\Delta_p f=\operatorname{div}(|\nabla f|^{p-2}\nabla f)$. A function is $p$-harmonic if $\Delta_p f=0$. The logarithmic transform and its inverse are

$$
\begin{aligned}
u_p &= -(p-1)\log v_p,\\
v_p &= e^{-u_p/(p-1)}.
\end{aligned}
$$

Here $v_p$ is positive. If $v_p$ is $p$-harmonic in $G$ with boundary value $e^{-h/(p-1)}$, the transformed function solves

$$
\begin{cases}
\Delta_p u_p=|\nabla u_p|^p & \text{in }G,\\
\operatorname{Tr}u_p=h & \text{on }\partial G.
\end{cases}
$$

We call this the $p$-IMCF equation. Its flux is $Z_p=|\nabla u_p|^{p-2}\nabla u_p$. The inverse transform gives the weighted divergence equation used in both proofs.

$$
\Delta_p v_p=0
\quad\Longleftrightarrow\quad
\operatorname{div}(e^{-u_p}Z_p)=0.
$$

### Definitions for the proofs

**Level-set equation.** The region reached before time $t$ is $E_t=\{u<t\}$. Where the arrival-time function $u$ is smooth and $\nabla u\ne0$, the outward unit normal is $\nabla u/|\nabla u|$ and IMCF gives

$$
\operatorname{div}\left(\frac{\nabla u}{|\nabla u|}\right)=|\nabla u|.
$$

**Variational weak solution.** The Huisken–Ilmanen formulation uses the functional below for locally Lipschitz functions, with the weight $|\nabla u|$ held fixed.

$$
J_u(w;K)=\int_K\bigl(|\nabla w|+w|\nabla u|\bigr)\,dV.
$$

The function $u$ is a weak solution if $J_u(u;K)\leq J_u(w;K)$ whenever $w$ is locally Lipschitz and $\{w\ne u\}\Subset K\Subset\Omega$. The notation $\Subset$ means compact containment, and $dV$ denotes Riemannian volume.

**Bounded variation and trace.** For $u\in BV_{\mathrm{loc}}$, the distributional derivative $Du$ is a locally finite vector-valued measure. Its total variation is the positive measure $|Du|$, and $|Du|(G)$ is the total variation on $G$. The decomposition

$$
Du=\nabla u\,dV+D^j u+D^c u
$$

separates the absolutely continuous, jump and Cantor parts. On the boundary of a smooth domain $G$, $\operatorname{Tr}u$ denotes the interior trace. Strict convergence in $BV(G)$ means convergence in $L^1(G)$ together with convergence of the total variations.

**Calibration.** For locally bounded $u\in BV_{\mathrm{loc}}$, a calibration is a vector field $\nu$ with $|\nu|\leq1$ almost everywhere and

$$
\operatorname{div}\nu=(\nu,Du)=|Du|
\qquad\text{as measures}.
$$

Here $(\nu,Du)=\operatorname{div}(u\nu)-u^*\operatorname{div}\nu$ is Anzellotti's pairing, with $u^*$ the precise representative. For locally Lipschitz $u$, it reduces to $(\nu\cdot\nabla u)\,dV$. In the comparison estimates, $(f)_+=\max\{f,0\}$ denotes the positive part.

## Mathematics

<!--
把 (BV) calibration 的 regularity、prescribed recovery 和帶有誤差率的結論分開寫。逐項填入 trace、domain 與解的 hypotheses，再選一個比較原理或 proof step。
-->

### Proof of Theorem 1.1

The boundary trace need not be smooth. We smooth it first and then let $p$ approach one. Compactness produces a limit. A comparison with the prescribed calibration will identify that limit with $u$.

On a small geodesic ball $G\Subset\Omega$, translate the calibrated $BV$ function $u$ so that $1\leq u\leq L$. Choose smooth boundary data $h_j$ in the same range.

::: derivation $\displaystyle h_j\to\operatorname{Tr}u\quad\text{in }L^1(\partial G)$
The $BV$ trace $h=\operatorname{Tr}u$ is in $L^1(\partial G)$ and takes values in $[1,L]$ almost everywhere. Smooth $h$ in boundary charts using nonnegative kernels of integral one. A nonnegative partition of unity combines these approximations while preserving both bounds.
:::

For each $j$ and $p>1$, solve the positive $p$-harmonic Dirichlet problem.

::: derivation $\displaystyle \begin{cases}\Delta_p V_{j,p}=0&\text{in }G,\\ V_{j,p}=e^{-h_j/(p-1)}&\text{on }\partial G.\end{cases}$
The boundary data are smooth and positive. Minimizing the $p$-energy with that trace gives the weak solution. Comparing with the constant boundary bounds yields $e^{-L/(p-1)}\leq V_{j,p}\leq e^{-1/(p-1)}$ throughout $G$.
:::

Apply Moser's transform to obtain a $p$-IMCF solution.

::: derivation $\displaystyle U_{j,p}=-(p-1)\log V_{j,p}$
The bounds on $V_{j,p}$ give $1\leq U_{j,p}\leq L$ and the boundary formula gives $\operatorname{Tr}U_{j,p}=h_j$. Write $\varepsilon=p-1$ and $Z_{j,p}=|\nabla U_{j,p}|^{p-2}\nabla U_{j,p}$. Differentiating the inverse transform gives $\nabla V_{j,p}=-(V_{j,p}/\varepsilon)\nabla U_{j,p}$. Since $V_{j,p}^{p-1}=e^{-U_{j,p}}$, the fluxes are related by

$$
|\nabla V_{j,p}|^{p-2}\nabla V_{j,p}
=-\varepsilon^{1-p}e^{-U_{j,p}}Z_{j,p}.
$$

Taking the divergence gives $\operatorname{div}(e^{-U_{j,p}}Z_{j,p})=0$. The product rule then gives $\operatorname{div}Z_{j,p}=|\nabla U_{j,p}|^p\,dV$.
:::

Choose $p_j\downarrow1$ after fixing each $h_j$. Write $U_j=U_{j,p_j}$ and $Z_j=Z_{j,p_j}$. Here $Z_{j,p}=|\nabla U_{j,p}|^{p-2}\nabla U_{j,p}$. The part of $|Z_j|$ above one vanishes against the full variation measure.

::: derivation $\displaystyle \int_G (|Z_j|-1)_+\,d|Du|\longrightarrow 0$
For fixed $h_j$, boundary barriers and the gradient maximum estimate give $\|Z_{j,p}\|_\infty\leq e^{L-1}(C_j/\varepsilon)^\varepsilon$, where $\varepsilon=p-1$. The constant $C_j$ may grow with the derivatives of the boundary data. Choosing $\varepsilon_j=p_j-1$ with $\varepsilon_j\log C_j\to0$ gives a global uniform flux bound.

On a compact subset $K\Subset G$, the logarithmic gradient estimate gives $|\nabla U_j|\leq B_K$ uniformly for large $j$. Since $|Z_j|=|\nabla U_j|^{\varepsilon_j}$, the excess is at most $\max\{1,B_K\}^{\varepsilon_j}-1$ on $K$. It tends to zero pointwise throughout $G$. The global bound gives dominated convergence against $|Du|$, including its Cantor part.
:::

Uniform interior gradient estimates and boundedness also give a locally Lipschitz subsequential limit.

::: derivation $\displaystyle \begin{gathered} U_{j_k}\longrightarrow v\\ \text{locally uniformly in }G\end{gathered}$
The gradient bounds give a common Lipschitz constant on each relatively compact geodesically convex ball. Apply Arzelà–Ascoli on a compact exhaustion and take a diagonal subsequence. The local Lipschitz bounds pass to $v$.
:::

Weighted comparison identifies this limit with the prescribed function. Testing the two fluxes with opposite exponential weights produces a positive term of size $\theta$. For fixed $0<\theta\leq 1/2$, the flux excess just estimated and the boundary mismatch both vanish. We can then send $\theta$ to zero.

::: derivation $\displaystyle U_j\longrightarrow u\quad\text{in }L^{2n/(n-1)}(G)$
Let $\mu=|Du|$ and let $\nu$ be the calibration, so $\operatorname{div}\nu=(\nu,Du)=\mu$ and $|\nu|\leq1$. With $a=1-\theta$ and $b=1+\theta$ for $0<\theta\leq 1/2$, set $s_j=|\nabla U_j|$. The opposite shifts in the exponents give

$$
\begin{aligned}
\operatorname{div}(e^{-au}\nu)&=\theta e^{-au}\mu,\\
\operatorname{div}(e^{-bU_j}Z_j)&=-\theta e^{-bU_j}s_j^{p_j}\,dV.
\end{aligned}
$$

The calibration excludes the jump part of $Du$, so the diffuse $BV$ chain rule applies. On $\{au-bU_j>k\}$ test the weighted flux difference with $(au-bU_j-k)_+$ and the unweighted difference with $(e^{-bU_j}-e^{k-au})_+$. Adding the two Green identities combines the mixed terms into a single pairing. The calibration and the bound on $\nu$ give

$$
(\nu-Z_j,D(au-bU_j))
\geq b(s_j^{p_j}-s_j)\,dV+a(1-|Z_j|)\,d\mu.
$$

The negative part is controlled by $C\varepsilon_j\,dV+C(|Z_j|-1)_+\,d\mu$. Swapping the two functions gives the other comparison direction. The $BV$ Sobolev inequality applied to the squared positive truncations yields

$$
\|u-U_j\|_{L^{2n/(n-1)}(G)}
\leq C\bigl(\theta+(A_j/\theta)^{1/2}\bigr).
$$

Here $A_j$ is the sum of the volume error, the integrated flux excess and the $L^1$ trace mismatch. All three tend to zero. Take $j\to\infty$ at fixed $\theta$ and then $\theta\downarrow0$.
:::

Thus $v=u$ almost everywhere. The representatives agree on overlaps, so $u$ has a locally Lipschitz representative and $Du$ has no singular part. Its calibration gives the variational inequality by testing $\operatorname{div}\nu=|\nabla u|$ against compactly supported variations and using $\nu\cdot\nabla w\leq|\nabla w|$ for each competitor $w$.

### Proof of Theorem 1.3

On a fixed smooth, relatively compact domain $G$ with nonempty boundary, let $u\in W^{1,\infty}(G)\cap C(\overline G)$ admit a calibration. Use its exact trace for the transformed solution $u_p$. Write $\varepsilon=p-1$, $s=|\nabla u_p|$ and $t=|\nabla u|$.

This time the boundary traces agree. The comparison can be localized to the sets where the error exceeds a chosen level. Controlling their sizes will turn the integral estimate into a uniform one.

Now $|Du|=t\,dV$. For $1<p<2$, let $\eta$ be a positive measure dominating the negative part of the comparison error in both directions. The boundedness of $t$ allows the following choice.

::: derivation $\displaystyle \eta=C\varepsilon\,dV$
With $a=1-\theta$ and $b=1+\theta$, the lower bounds in the two comparison directions factor as $(bs-at)(s^\varepsilon-1)$ and $(as-bt)(s^\varepsilon-1)$. For $s\leq1$, the negative part is at most a constant times $s(1-s^\varepsilon)\leq\varepsilon/e$. For $s>1$, a negative product requires an upper bound on $s$ in terms of $\|t\|_\infty$. On this bounded range, $s^\varepsilon-1\leq\varepsilon(s-1)$. Both bounds give a loss of order $\varepsilon$ with respect to volume.
:::

After a common translation so that $u,u_p\geq1$, set $w_\theta=|u-u_p|-\theta(u+u_p)$. For $q=2n/(n-1)$ and $k\geq0$, comparison gives

::: derivation $\displaystyle \begin{gathered}\|(w_\theta-k)_+\|_{L^q(G)}^2\\ \leq \frac{C\varepsilon}{\theta}|\{w_\theta>k\}|\end{gathered}$
The matching trace makes $w_\theta<0$ on $\partial G$. Hence the positive truncations are supported in the interior and contribute no boundary term in the comparison. The source terms from the weighted fluxes control $\theta$ times the total variation of the squared truncation. The error measure of its positivity set is bounded by $C\varepsilon|\{w_\theta>k\}|$. Apply the endpoint $BV$ Sobolev inequality to the square to obtain the stated $L^q$ bound.
:::

The layer-cake formula upgrades this estimate to a bound on the largest positive value of $w_\theta$.

::: derivation $\displaystyle \|(w_\theta)_+\|_\infty\leq C(\varepsilon/\theta)^{1/2}$
Set $\Phi(k)=\int_G(w_\theta-k)_+\,dV$ and $B=C(\varepsilon/\theta)^{1/2}$. Layer cake gives $-\Phi'(k)=|\{w_\theta>k\}|$ almost everywhere. Hölder's inequality and the truncation estimate yield

$$
\Phi(k)\leq B(-\Phi'(k))^{1+1/(2n)}.
$$

Where $\Phi>0$, this means $-(\Phi^{1/(2n+1)})'\geq B^{-2n/(2n+1)}/(2n+1)$. Also $\Phi(0)\leq B|G|^{1+1/(2n)}$. Integrating forces $\Phi$ to vanish by height $(2n+1)B|G|^{1/(2n)}$. Continuity then bounds the positive maximum by that height.
:::

The definition of $w_\theta$ adds a cost of order $\theta$. Equating this with $(\varepsilon/\theta)^{1/2}$ gives $\theta=\varepsilon^{1/3}$.

::: derivation $\displaystyle \|u_p-u\|_\infty\leq C(p-1)^{1/3}$
Restoring $\theta(u+u_p)$ gives $\|u_p-u\|_\infty\leq C(\theta+(\varepsilon/\theta)^{1/2})$. The first term grows with $\theta$, and the second decreases. Equating their scales gives $\theta^{3/2}\asymp\varepsilon^{1/2}$. Taking $\theta=\tfrac12\varepsilon^{1/3}$ yields the bound.
:::

The common trace also allows a direct comparison of the two total variations.

::: derivation $\displaystyle \begin{gathered}\bigl|\,|Du_p|(G)-|Du|(G)\,\bigr|\\\leq C(p-1)^{1/3}\end{gathered}$
Put $\delta=\|u_p-u\|_\infty$ and $Z_p=|\nabla u_p|^{p-2}\nabla u_p$. Test the divergence-free fluxes $e^{-u_p}Z_p$ and $e^{-u}\nu$ with $e^{u_p}-e^u$, which has zero trace. Hölder's inequality for the first test and calibration for the second give

$$
\begin{aligned}
\int_G s^p\,dV &\leq e^{p\delta}\int_G t^p\,dV,\\
\int_G t\,dV &\leq e^\delta\int_G s\,dV.
\end{aligned}
$$

Since $s\leq s^p+\varepsilon/e$ and $t^p\leq t+C\varepsilon$ for bounded $t$, the two tests bound the absolute difference of the total variations by $C(\delta+\varepsilon)$. The uniform rate gives the stated estimate.
:::

The constants depend on the domain, the oscillation of $u$ and its gradient bound. Uniform convergence and convergence of the total variations give strict convergence in $BV(G)$.

<!-- [Full comparison and regularity arguments in Sections 3–4](https://arxiv.org/html/2611.10533v1#S3) -->

## Related Materials

<!--
已有 NCTS seminar 的公開議程。若有你願公開的 slides、錄影或 notes，在此加入連結。
-->
