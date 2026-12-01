import test from 'node:test';
import assert from 'node:assert/strict';
import {createContext,parseExpression,MathError} from './expression.mjs';
const math=createContext();
const result=(text,vars)=>math.evaluate(text,vars).toString();
const rejects=(text,code,vars)=>assert.throws(()=>math.evaluate(text,vars),error=>error instanceof MathError&&error.code===code);

test('decimal arithmetic, polynomial precedence, negative powers and right associativity',()=>{
  assert.equal(result('0.1+0.2'),'0.3');assert.equal(result('-2^2'),'-4');assert.equal(result('(-2)^2'),'4');
  assert.equal(result('2^3^2'),'512');assert.equal(result('2^-3'),'0.125');assert.equal(result('3*t^2-2*t+1',{t:'-2'}),'17');
  assert.equal(result('x*y+z',{x:'2.5',y:'4',z:'-1'}),'9');assert.equal(result('7%3'),'1');
});
test('piecewise conditions and logical operators evaluate only their selected branch',()=>{
  assert.equal(result('t<0 ? -t : sqrt(t)',{t:'-4'}),'4');assert.equal(result('if(t==0,7,1/t)',{t:'0'}),'7');
  assert.equal(result('0 && 1/0'),'0');assert.equal(result('1 || log(-1)'),'1');assert.equal(result('!0'),'1');
  assert.equal(result('t<0?-1:t>0?1:0',{t:'0'}),'0');assert.equal(result('t>=1 && t<=3',{t:'2'}),'1');
});
test('function whitelist covers real arithmetic and rejects domains and singularities',()=>{
  assert.equal(result('sqrt(9)+abs(-2)+floor(1.9)+ceil(1.1)'),'8');assert.equal(result('log(8,2)'),'3');
  assert.equal(result('log10(100)'),'2');assert.equal(result('min(3,1,2)+max(3,1,2)'),'4');
  for(const text of ['1/0','1%0','0^-1'])rejects(text,'DIVISION_BY_ZERO');
  for(const text of ['sqrt(-1)','ln(0)','log(-1)','log(2,1)','acos(2)','asin(-2)','(-1)^.5'])rejects(text,'DOMAIN');
  rejects('0^0','UNDEFINED');rejects('atan2(0,0)','UNDEFINED');rejects('sin(1,2)','ARGUMENT_COUNT');
});
test('safe parser rejects JavaScript, properties, assignment, unknown calls and accessor parameters',()=>{
  for(const text of ['globalThis','constructor','__proto__','process','eval(1)','Function(1)','Infinity','NaN'])assert.throws(()=>math.evaluate(text),MathError);
  for(const text of ['t.constructor','this.x','t=1','[1][0]','(()=>1)()','1;2','"test"','2t','2**3'])assert.throws(()=>math.evaluate(text,{t:1}),MathError);
  rejects('fetch(1)','UNSUPPORTED_FUNCTION');rejects('missing+1','UNKNOWN_VARIABLE');
  let called=false;const parameters={get t(){called=true;return 1;}};rejects('t','INVALID_PARAMETERS',parameters);assert.equal(called,false);
  rejects('t','INVALID_NUMBER',{t:{toString(){throw Error('must not run');}}});
});
test('compiled AST is immutable and does not retain prior variables',()=>{
  const compiled=math.compile('a*t+1');assert(Object.isFrozen(compiled.ast));assert.equal(compiled.ast.type,'binary');
  assert.equal(compiled.evaluate({a:2,t:3}).toString(),'7');assert.equal(compiled.evaluate({a:3,t:4}).toString(),'13');
  assert.throws(()=>compiled.evaluate({t:1}),{code:'UNKNOWN_VARIABLE'});assert.equal(parseExpression('sin(t)').type,'call');
});
test('finite extreme positive and negative times remain decimal values without a fixed time cap',()=>{
  assert.equal(result('t',{t:'1e100'}),'1e+100');assert.equal(result('t',{t:'-1e100'}),'-1e+100');
  assert.equal(result('t/t',{t:'1e100000'}),'1');assert.equal(result('t',{t:'1e100000'}),'1e+100000');
  rejects('t','INVALID_NUMBER',{t:'Infinity'});
});
test('precision loss, numeric range and underflow have explicit statuses',()=>{
  rejects('t+1','PRECISION_LOSS',{t:'1e100'});rejects('1e100-1','PRECISION_LOSS');
  assert.equal(createContext({precision:120}).evaluate('t+1-t',{t:'1e100'}).toString(),'1');
  rejects('exp(1e100)','OVERFLOW');rejects('exp(-1e100)','UNDERFLOW');
  rejects('1e9999999999999999','NUMERICAL_RANGE');rejects('1e-9999999999999999','UNDERFLOW');
  assert.throws(()=>createContext({precision:10}),{code:'PRECISION_LIMIT'});assert.throws(()=>createContext({precision:513}),{code:'PRECISION_LIMIT'});
});
test('period reduction handles huge exact periods without floating-point phase loss',()=>{
  assert.equal(result('sinpi(t)',{t:'1e100'}),'0');assert.equal(result('cospi(t)',{t:'1e100'}),'1');
  assert.equal(result('sinpi(t)',{t:'-1e100'}),'0');assert.equal(result('sinpi(.5)'),'1');assert.equal(result('sinpi(-.5)'),'-1');
  assert.equal(result('cospi(.5)'),'0');assert.equal(result('cospi(1)'),'-1');assert.equal(result('sinpi(1.5)'),'-1');
  assert.equal(result('sinpi(-1.5)'),'1');assert.equal(result('sinpi(t)',{t:'10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000.5'}),'1');
  rejects('sin(t)','PRECISION_LIMIT',{t:'1e100'});
  const accurate=createContext({precision:150}).evaluate('sin(t)',{t:'1e100'});
  assert(accurate.isFinite());assert(accurate.abs().lte(1));
});
test('high precision numerical functions agree with analytic identities to declared tolerance',()=>{
  const c=createContext({precision:100});assert(c.evaluate('sqrt(2)^2-2').abs().lt('1e-98'));
  assert(c.evaluate('sin(.4)^2+cos(.4)^2-1').abs().lt('1e-98'));
  assert(c.evaluate('exp(ln(7))-7').abs().lt('1e-98'));
  assert(c.evaluate('sinpi(1/6)-.5').abs().lt('1e-98'));
  assert(c.evaluate('atan2(1,1)-pi/4').abs().lt('1e-98'));
});
test('expression size and nesting budgets fail explicitly',()=>{
  rejects('1'.repeat(4097),'RESOURCE_LIMIT');rejects('('.repeat(70)+'1'+')'.repeat(70),'RESOURCE_LIMIT');
  rejects(Array.from({length:300},()=>1).join('+'),'RESOURCE_LIMIT');
});

test('a tangent pole cannot masquerade as a large finite result',()=>{
 const ctx=createContext({precision:50});assert.throws(()=>ctx.evaluate('tan(pi/2)'),error=>error.code==='PRECISION_LIMIT');
 assert(ctx.evaluate('tan(0.5)').isFinite());
});
