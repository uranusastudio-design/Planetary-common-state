// 任何平滑的圈，順著彎曲的方向慢慢縮（曲線縮短流，Grayson 1987），不會打叉，最後變成正圓。倒著放＝正圓變成那個圈。
import{crosses}from'./squares.mjs';const{hypot,cos,sin,PI,sqrt,abs,max,min}=Math;
const len=P=>P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+hypot(q[0]-p[0],q[1]-p[1])},0),area=P=>P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+(p[0]*q[1]-p[1]*q[0])/2},0);
export const even=(P,N)=>{const L=len(P),o=[];let i=0,a=0,d=0;for(let k=0;k<N;k++){const t=L*k/N;for(;;){const p=P[i%P.length],q=P[(i+1)%P.length];d=hypot(q[0]-p[0],q[1]-p[1]);if(a+d>=t||i>P.length*2){const f=d?(t-a)/d:0;o.push([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])]);break}a+=d;i++}}return o};
const norm=P=>{const A=area(P),s=sqrt(PI/abs(A));let cx=0,cy=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length],w=p[0]*q[1]-p[1]*q[0];cx+=(p[0]+q[0])*w;cy+=(p[1]+q[1])*w});cx/=6*A;cy/=6*A;return P.map(p=>[(p[0]-cx)*s,(p[1]-cy)*s])};
export const round=P=>4*PI*abs(area(P))/len(P)**2;
const solve=(b,c)=>{const n=b.length;// (1+2c)x_i − c x_{i±1}＝b，頭尾相接
 const tri=d=>{const u=new Float64Array(n),y=new Float64Array(n);const D=1+2*c;let m=D+c;u[0]=-c/m;y[0]=d[0]/m;for(let i=1;i<n;i++){const di=i===n-1?D+c:D;m=di+c*u[i-1];u[i]=-c/m;y[i]=(d[i]+c*y[i-1])/m}for(let i=n-2;i>=0;i--)y[i]-=u[i]*y[i+1];return y};
 const y=tri(b),e=new Float64Array(n);e[0]=e[n-1]=-c;const z=tri(e),v=(y[0]+y[n-1])/(1+z[0]+z[n-1]);return y.map((a,i)=>a-v*z[i])};
export const flow=(P,N=180)=>{let Q=norm(even(P,N));const F=[Q];for(let k=0;k<4000&&round(Q)<.9996;k++){const h=len(Q)/N,dt=.0016,c=dt/h/h,x=solve(Q.map(p=>p[0]),c),y=solve(Q.map(p=>p[1]),c);Q=norm(even(Q.map((_,i)=>[x[i],y[i]]),N));F.push(Q)}return F};
// 毛毛蟲形的圈：一條隨機彎的背脊，兩邊各鼓出去
export const worm=(R=Math.random)=>{for(;;){const n=90,L=5+3*R(),w=.26+.12*R(),a=[1,2,3].map(()=>(R()-.5)*2),f=R()*6;let x=0,y=0;const S=[];for(let i=0;i<=n;i++){const u=i/n,t=f+3.4*a[0]*u+2.2*a[1]*sin(2*PI*u)+1.8*a[2]*sin(4*PI*u+f);S.push([x,y,t,w*(1+.25*sin(9*u+f))]);x+=L/n*cos(t);y+=L/n*sin(t)}const cap=(s,b)=>[...Array(13)].map((_,k)=>{const q=s[2]+b+PI*(k+1)/14;return[s[0]+s[3]*cos(q),s[1]+s[3]*sin(q)]}),P=[...S.map(s=>[s[0]+s[3]*sin(s[2]),s[1]-s[3]*cos(s[2])]),...cap(S[n],-PI/2),...S.slice().reverse().map(s=>[s[0]-s[3]*sin(s[2]),s[1]+s[3]*cos(s[2])]),...cap(S[0],PI/2)];if(!crosses(P)&&round(P)<.42)return P}};
