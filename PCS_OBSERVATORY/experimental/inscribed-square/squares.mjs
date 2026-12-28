// 圈：一串點 [[x,y],…]，頭尾相接。回傳所有內接正方形 {c:圓心, r:半徑, f:角度, p:四個角, s:邊長}。
const hyp=Math.hypot;
export function squares(P,min=1e-3){const n=P.length,X=P.map(p=>p[0]),Y=P.map(p=>p[1]),x0=Math.min(...X),y0=Math.min(...Y),W=Math.max(Math.max(...X)-x0,Math.max(...Y)-y0),G=Math.max(8,Math.round(Math.sqrt(n)*2.5)),h=W/G*1.0001,grid=Array.from({length:G*G},()=>[]),U=P.map((p,i)=>[P[(i+1)%n][0]-p[0],P[(i+1)%n][1]-p[1]]);
  const cell=v=>Math.max(0,Math.min(G-1,Math.floor(v/h))),box=(a,b,c,d,f)=>{if(c<x0||a>x0+W||d<y0||b>y0+W)return;for(let i=cell(a-x0);i<=cell(c-x0);i++)for(let j=cell(b-y0);j<=cell(d-y0);j++)f(grid[i*G+j])};
  const lo=[],hi=[];for(let i=0;i<n;i++){const[a,b]=P[i],[c,d]=P[(i+1)%n];lo.push([Math.min(a,c),Math.min(b,d)]);hi.push([Math.max(a,c),Math.max(b,d)]);box(...lo[i],...hi[i],g=>g.push(i))}
  const near=(a,b,c,d)=>{const o=new Set;box(a,b,c,d,g=>{for(const k of g)if(lo[k][0]<=c&&hi[k][0]>=a&&lo[k][1]<=d&&hi[k][1]>=b)o.add(k)});return o},out=[],e=1e-9*W;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){if(i===j)continue;const[ax,ay]=P[i],[ux,uy]=U[i],[bx,by]=P[j],[vx,vy]=U[j];
    // B=b+tv，A=a+su；C=B+R(B−A)，D=A+R(B−A)，R 是左轉 90 度
    const cx=bx-(by-ay),cy=by+(bx-ax),dx=ax-(by-ay),dy=ay+(bx-ax),Cs=[uy,-ux],Ct=[vx-vy,vy+vx],Ds=[ux+uy,uy-ux],Dt=[-vy,vx],ext=(o,s,t)=>[o+Math.min(0,s)+Math.min(0,t)-e,o+Math.max(0,s)+Math.max(0,t)+e];
    const[a1,a2]=ext(cx,Cs[0],Ct[0]),[b1,b2]=ext(cy,Cs[1],Ct[1]),K=near(a1,b1,a2,b2);if(!K.size)continue;const[c1,c2]=ext(dx,Ds[0],Dt[0]),[d1,d2]=ext(dy,Ds[1],Dt[1]),L=near(c1,d1,c2,d2);
    for(const k of K){const[wx,wy]=U[k],m=[Cs[0]*wy-Cs[1]*wx,Ct[0]*wy-Ct[1]*wx,(P[k][0]-cx)*wy-(P[k][1]-cy)*wx];for(const l of L){const[zx,zy]=U[l],q=[Ds[0]*zy-Ds[1]*zx,Dt[0]*zy-Dt[1]*zx,(P[l][0]-dx)*zy-(P[l][1]-dy)*zx],D=m[0]*q[1]-m[1]*q[0];if(Math.abs(D)<1e-13*W**4*(1/n)**4)continue;const s=(m[2]*q[1]-m[1]*q[2])/D,t=(m[0]*q[2]-m[2]*q[0])/D,z=1e-9;if(s<-z||s>1+z||t<-z||t>1+z)continue;
      const A=[ax+s*ux,ay+s*uy],B=[bx+t*vx,by+t*vy],C=[B[0]-(B[1]-A[1]),B[1]+(B[0]-A[0])],E=[A[0]-(B[1]-A[1]),A[1]+(B[0]-A[0])],on=(p,k)=>{const g=((p[0]-P[k][0])*U[k][0]+(p[1]-P[k][1])*U[k][1])/(U[k][0]**2+U[k][1]**2);return g>-z&&g<1+z};if(!on(C,k)||!on(E,l))continue;const side=hyp(B[0]-A[0],B[1]-A[1]);if(side<min*W)continue;const M=[(A[0]+C[0])/2,(A[1]+C[1])/2];
      if(!out.some(o=>hyp(o.c[0]-M[0],o.c[1]-M[1])<1e-9*W&&Math.abs(o.s-side)<1e-9*W&&[A,B,C,E].every(p=>o.p.some(q=>hyp(p[0]-q[0],p[1]-q[1])<1e-9*W))))out.push({c:M,r:side/Math.SQRT2,f:Math.atan2(A[1]-M[1],A[0]-M[0]),p:[A,B,C,E],s:side})}}}
  return out.sort((a,b)=>b.s-a.s)}
export function crosses(P){const n=P.length,o=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;const a=P[i],b=P[i+1],c=P[j],d=P[(j+1)%n];if(o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0)return[i,j]}return null}
export const gap=(P,p)=>{let m=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],u=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/(u[0]**2+u[1]**2)));m=Math.min(m,hyp(p[0]-a[0]-t*u[0],p[1]-a[1]-t*u[1]))}return m};
