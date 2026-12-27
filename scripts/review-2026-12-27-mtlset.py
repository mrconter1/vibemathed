# Independent LCF-style checker for MTL_set (rules as in Sanada, arXiv 2612.36986, Section 2) and
# replay of the derivation of "=> 0". Theorem objects can only be made by the kernel rules below.
import sys, itertools
from collections import Counter
sys.setrecursionlimit(100000)
_tab={}
class N:                       # hash-consed node, locally nameless
    __slots__=('k','a','id','lc','fv')
def mk(k,*a):
    key=(k,)+tuple(x.id if isinstance(x,N) else ('#',x) for x in a)
    if key in _tab: return _tab[key]
    n=N(); n.k=k; n.a=a; n.id=len(_tab)
    if k=='b': n.lc=a[0]+1; n.fv=frozenset()
    elif k=='v': n.lc=0; n.fv=frozenset(a)
    else:
        m=max([x.lc for x in a],default=0); n.lc=max(0,m-1) if k in('abs','all') else m
        n.fv=frozenset().union(*[x.fv for x in a])
    _tab[key]=n; return n
TERM={'b','v','abs'}
def isT(n): return n.k in TERM
b=lambda i:mk('b',i); v=lambda s:mk('v',s)
def mem(s,t): assert isT(s) and isT(t); return mk('mem',s,t)
Z=mk('0'); I=mk('1')
def bi(k,p,q): assert not isT(p) and not isT(q); return mk(k,p,q)
imp=lambda p,q:bi('imp',p,q); ten=lambda p,q:bi('ten',p,q); con=lambda p,q:bi('and',p,q); dis=lambda p,q:bi('or',p,q)
def subst(n,i,t):              # replace bound index i by locally closed t
    if n.lc<=i: return n
    if n.k=='b': return t if n.a[0]==i else n
    j=i+1 if n.k in('abs','all') else i
    return mk(n.k,*[subst(x,j,t) for x in n.a])
def close(n,x,i=0):
    if x not in n.fv: return n
    if n.k=='v': return b(i)
    j=i+1 if n.k in('abs','all') else i
    return mk(n.k,*[close(y,x,j) for y in n.a])
def Abs(x,p): assert not isT(p); return mk('abs',close(p,x))
def All(x,p): assert not isT(p); return mk('all',close(p,x))
def inst(q,t): assert isT(t) and t.lc==0; return subst(q.a[0],0,t)
# ---------------- kernel ----------------
_key=object(); steps=0
class Th:
    __slots__=('L','R')
    def __init__(s,key,L,R):
        global steps
        assert key is _key; steps+=1
        assert all(p.lc==0 and not isT(p) for p in L) and (R is None or (R.lc==0 and not isT(R)))
        s.L=Counter({p:c for p,c in L.items() if c>0}); s.R=R
def rm(L,p,c=1): assert L[p]>=c,'missing assumption'; M=L.copy(); M[p]-=c; return +M
def T(L,R): return Th(_key,L,R)
def Id(p): return T(Counter([p]),p)
def cut(d,e): assert d.R is not None; return T(d.L+rm(e.L,d.R),e.R)          # one copy
def WL(d,p): return T(d.L+Counter([p]),d.R)
def WR(d,p): assert d.R is None; return T(d.L,p)
def ZL(): return T(Counter([Z]),None)
def ZR(d): assert d.R is None; return T(d.L,Z)
def tenL(d,p,q): return T(rm(rm(d.L,p),q)+Counter([ten(p,q)]),d.R)
def tenR(d,e): return T(d.L+e.L,ten(d.R,e.R))
def impL(d,e,q): return T(d.L+rm(e.L,q)+Counter([imp(d.R,q)]),e.R)
def impR(d,p): return T(rm(d.L,p),imp(p,d.R))
def andL(d,p,c): assert c.k=='and' and p in c.a; return T(rm(d.L,p)+Counter([c]),d.R)
def andR(d,e): assert d.L==e.L; return T(d.L,con(d.R,e.R))
def orL(d,p,e,q): 
    A=rm(d.L,p); assert A==rm(e.L,q) and d.R is e.R; return T(A+Counter([dis(p,q)]),d.R)
def PL(p,q): return T(Counter(),dis(imp(p,q),imp(q,p)))
def allL(d,q,t): assert q.k=='all'; return T(rm(d.L,inst(q,t))+Counter([q]),d.R)
def allR(d,x): assert all(x not in p.fv for p in d.L); return T(d.L,All(x,d.R))
def memL(d,t,s): assert s.k=='abs'; return T(rm(d.L,inst(s,t))+Counter([mem(t,s)]),d.R)
def memR(d,t,s): assert s.k=='abs' and d.R is inst(s,t); return T(d.L,mem(t,s))
# ---------------- derived ----------------
neg=lambda p:imp(p,Z); H=lambda p:imp(neg(p),p); Lo=lambda p:imp(p,neg(p)); sq=lambda p:ten(p,p)
def Hk(p,k):
    for _ in range(k): p=H(p)
    return p
def pw(p,m):                   # m a power of two: iterated square
    while m>1: p=sq(p); m//=2
    return p
def zero_to(p): return WR(ZL(),p)
def cutall(d,e):               # cut away every copy of d.R in e
    for _ in range(e.L[d.R]): e=cut(d,e)
    return e
def weakto(d,L):
    for p,c in (L-d.L).items():
        for _ in range(c): d=WL(d,p)
    assert d.L==L; return d
def split(d1,p,m,d2,q,n):      # Lemma 3.1, p=A->B, q=B->A ; common context
    A,B=p.a; assert q is imp(B,A)
    if m==0: return d1
    if n==0: return d2
    x=split(d1,p,m-1,WL(d2,p),q,n) if m>1 else d1      # context C,p : m-1 copies of p left / n of q
    if m>1: pass
    # x : C, p => r   (all but one p removed)
    y=split(WL(d1,q),p,m,d2,q,n-1) if n>1 else d2      # C, q => r
    return cut(PL(A,B),orL(x,p,y,q))
def low0(p):                   # Lo(p),p,p => 0
    return impL(Id(p),impL(Id(p),ZR(ZL()),Z),neg(p))
def prop32(d,p):               # d: H(p)^m => r   gives p,p => r
    h=H(p); l=Lo(p); m=d.L[h]; assert set(d.L)<= {h}
    e=cut(low0(p),zero_to(d.R)); C=Counter([p,p])
    return split(weakto(d,d.L+C),h,m,e,l,1)
def cor33(d,p): return impR(impR(prop32(d,p),p),p)     # => Lo(p)
def rule1(d,p):                # G,p=>r  gives H(p),G,G=>H(r)
    r=d.R; x=impR(impL(d,ZR(ZL()),Z),p)                # neg r, G => neg p
    y=impL(x,Id(p),p)                                  # H(p),neg r,G => p
    return impR(cut(y,d),neg(r))
def rule2(d,p):                # G,p=>0  gives H(p),G,G=>0
    return cut(impL(impR(d,p),Id(p),p),d)
def tenLs(d,p): return tenL(d,p,p)
def prop35(d,p,k):             # d: H(p)^m => r   gives H^k(p^2) => r
    h=H(p); l=Lo(p); m=d.L[h]; assert set(d.L)<={h}
    e=tenLs(low0(p),p); f=sq(p)
    for _ in range(k): e=rule2(e,f); f=H(f)
    e=cut(e,zero_to(d.R)); n=e.L[l]
    return split(WL(d,f),h,m,e,l,n)
def idpow(p,m):                # p^[m] => pw(p,m)
    if m==1: return Id(p)
    x=idpow(p,m//2); return tenR(x,x)
def p35(p,k,m): return prop35(idpow(H(p),m),p,k)       # H^k(p^2) => H(p)^m
def square(d,p):               # p=>r gives p^2=>r^2
    return tenLs(tenR(d,d),p)
def pwmap(d,p,m):
    while m>1: d=square(d,p); p=sq(p); m//=2
    return d
def toH(d): return impR(WL(d,neg(d.R)),neg(d.R))       # G=>r gives G=>H(r)
def mono(d,p): return rule1(d,p)                       # p=>r gives H(p)=>H(r)
_c=itertools.count()
def fresh(): return 'x%d'%next(_c)
def S(t):
    x=fresh(); return Abs(x,H(sq(mem(t,t))))
def grd(t,p): return con(mem(t,p),H(mem(t,t)))
def Cl(p):
    x=fresh(); return All(x,imp(grd(v(x),p),sq(grd(S(v(x)),p))))
def Inv(x,p): return con(grd(x,p),sq(Cl(p)))
def Sfrom(t): s=S(t); f=H(sq(mem(t,t))); return memL(Id(f),s,s)   # S t in S t => H((t in t)^2)
def Sto(t): s=S(t); f=H(sq(mem(t,t))); return memR(Id(f),s,s)
def cond1(x,p):
    g=grd(x,p); return andL(andL(Id(H(mem(x,x))),H(mem(x,x)),g),g,Inv(x,p))
def step6(t,p):                # Cl(p), t e p => (St e p)^2
    A=grd(t,p); B=sq(grd(S(t),p)); return allL(impL(Id(A),Id(B),B),Cl(p),t)
def qset(): x=fresh(); return Abs(x,pw(mem(v(x),v(x)),4))
def q_to(t):                   # t e q => (t in t)^4
    q=qset(); f=pw(mem(t,t),4); return andL(memL(Id(f),t,q),mem(t,q),grd(t,q))
def q_from(t):
    q=qset(); a=mem(t,t); f=pw(a,4); left=memR(Id(f),t,q)
    r=toH(Id(a)); r=tenLs(WL(r,a),a); r=tenLs(WL(r,sq(a)),sq(a)); return andR(left,r)
def Clq():
    y=fresh(); t=v(y); q=qset(); a=mem(t,t); s=S(t)
    d=cut(q_to(t),p35(sq(a),0,8))                      # t e q => H(a^2)^8
    d=cut(d,pwmap(Sto(t),H(sq(a)),8)); d=cut(d,square(q_from(s),pw(mem(s,s),4)))
    return allR(impR(d,grd(t,q)),y)
def cond3(x):                  # (x in x)^[4] => Inv_x(q)
    a=mem(x,x); q=qset(); l=cut(idpow(a,4),q_from(x)); c=Clq(); r=tenR(c,c)
    return andR(l,weakto(r,l.L))
def lem68(x,p,t):              # H(Inv),H(t e p)^2 => H(St e p)^4
    g=grd(t,p); i=Inv(x,p); d=rule1(step6(t,p),g)
    d=andL(tenLs(d,Cl(p)),sq(Cl(p)),i); d=rule1(d,i); d=tenLs(d,H(g))
    return cut(d,p35(grd(S(t),p),2,4))
def plus(p): x=fresh(); return Abs(x,sq(H(grd(S(v(x)),p))))
def pl_to(x,p):
    f=sq(H(grd(S(x),p))); return andL(memL(Id(f),x,plus(p)),mem(x,plus(p)),grd(x,plus(p)))
def pl_from(x,p):
    s=S(x); g=grd(s,p); a=mem(x,x); f=sq(H(g))
    d=andL(Id(H(mem(s,s))),H(mem(s,s)),g); d=mono(d,g)              # H(g)=>H^2(s in s)
    e=mono(mono(Sfrom(x),mem(s,s)),H(mem(s,s)))                     # H^2(s in s)=>H^3(a^2)
    d=cut(cut(d,e),p35(a,3,1)); d=tenLs(WL(d,H(g)),H(g))
    return andR(memR(Id(f),x,plus(p)),d)
def seven(x,p,t):
    d=lem68(x,p,t); return cut(d,square(pl_from(t,p),sq(H(grd(S(t),p)))))
def cond2(x,p):                # H(Inv_x p)^[3] => Inv_x(p+)
    i=Inv(x,p); g=grd(x,p); pp=plus(p)
    m=mono(andL(Id(g),g,i),i); d=cut(tenR(m,m),seven(x,p,x))
    gp=grd(x,pp); d=cut(d,tenLs(WL(Id(gp),gp),gp))
    y=fresh(); t=v(y); c=cut(pl_to(t,p),seven(x,p,S(t)))
    c=allR(impR(c,grd(t,pp)),y); assert c.R is Cl(pp)
    c=tenR(c,c); return andR(d,weakto(c,d.L))
def main():
    x=fresh(); pi=fresh(); d=Abs(x,All(pi,Lo(Inv(v(x),v(pi))))); dd=mem(d,d)
    def l53(p):
        i=Inv(d,p); body=inst(d,d); return memL(allL(low0(i),body,p),d,d)
    def l54(p):
        i=Inv(d,p); return cut(cond1(d,p),rule2(l53(p),dd))
    l55=cutall(cond3(d),l54(qset()))
    w=fresh(); p=v(w); i=Inv(d,p)
    e=cutall(cond2(d,p),l54(plus(p))); e=cor33(e,i); l56=memR(allR(e,w),d,d)
    assert not l56.L and l56.R is dd
    r=cutall(l56,l55); return r,l55
def value(p,val):              # sanity: propositional [0,1] semantics of the connectives
    k=p.k
    if k=='0': return 0.
    if k=='1': return 1.
    if p in val: return val[p]
    x,y=[value(q,val) for q in p.a]
    return {'imp':min(1,1-x+y),'ten':max(0,x+y-1),'and':min(x,y),'or':max(x,y)}[k]
if __name__=='__main__':
    A,B=mem(v('A'),v('A')),mem(v('B'),v('B'))
    for m in(1,2,3): 
        r=prop32(idpow(H(A),2) if m==2 else Id(H(A)),A)
    for i in range(101):
        a=i/100
        for t in (p35(A,0,4),p35(A,2,2),p35(A,3,1),prop32(Id(H(A)),A)):
            s=0
            for f,c in t.L.items(): s+=c*(1-value(f,{A:a}))
            assert max(0,1-s)<=value(t.R,{A:a})+1e-9
    print('propositional lemmas sound in [0,1]')
    r,l55=main()
    print('d in d copies used:',sum(l55.L.values()),'| rule applications:',steps,'| formulas/terms:',len(_tab))
    print('FINAL  left side empty:',not r.L,' right side is 0:',r.R is Z)
