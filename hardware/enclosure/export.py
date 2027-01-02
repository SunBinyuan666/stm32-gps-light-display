"""Rebuild model.py, run the fit check, export files and previews to out/. Needs build123d, vtk and numpy: python -B export.py"""
import sys
from pathlib import Path
import build123d as b
H=Path(__file__).resolve().parent; O=H/"out"; O.mkdir(exist_ok=True)
ns={"show":lambda s,n="":None}
exec(compile((H/"model.py").read_text("utf8"),"model.py","exec"),ns)
exec(compile((H/"check.py").read_text("utf8"),"check.py","exec"),ns)
Pos,Rot=b.Pos,b.Rot; T=ns["TOP_Z"]; one=lambda s:s.solids()[0]
base,lid,key,cap=[one(ns[k]) for k in("base","lid","key","cap")]
ns["run_check"](1.6)
parts,mock=ns["run_check"](1.2)
for f in("press_check","path_check","sight_check"): ns[f]()
def clean_stl(f):
    # snap float dust such as -3e-15 so shared vertices match exactly, then require a closed mesh
    import numpy as np
    d=f.read_bytes(); n=int.from_bytes(d[80:84],"little")
    t=np.frombuffer(d[84:],dtype=np.dtype([("v","<f4",(4,3)),("a","<u2")]),count=n).copy()
    t["v"][:,1:]=np.round(t["v"][:,1:].astype(float),5)+0.0
    v=t["v"][:,1:]; ok=~((v[:,0]==v[:,1]).all(1)|(v[:,1]==v[:,2]).all(1)|(v[:,0]==v[:,2]).all(1)); t=t[ok]
    f.write_bytes(d[:80]+len(t).to_bytes(4,"little")+t.tobytes())
    _,i=np.unique(t["v"][:,1:].reshape(-1,3),axis=0,return_inverse=True); i=i.reshape(-1,3)
    e=np.sort(np.vstack([i[:,[0,1]],i[:,[1,2]],i[:,[2,0]]]),axis=1); c=np.unique(e,axis=0,return_counts=True)[1]
    assert (c==2).all(), (f.name,"open edges",int((c!=2).sum()))
    return len(t)
pr={"1_base":Pos(0,0,-ns["BOT_Z"])*base,"2_lid":Pos(0,ns["PCB_W"],T)*Rot(180,0,0)*lid,"3_key_x3":key,"4_swd_cover":cap}
for n,s in pr.items():
    b.export_stl(s,str(O/f"{n}.stl"),tolerance=.02,angular_tolerance=.15,ascii_format=False); print('mesh closed, triangles',clean_stl(O/f"{n}.stl")); b.export_step(s,str(O/f"{n}.step"))
    bb=s.bounding_box(); assert s.is_valid and abs(bb.min.Z)<1e-3; print(n,[round(v,2) for v in bb.size],round(s.volume/1000,2),"cm3")
kids=[]
for n,s in parts.items():
    s=b.Compound([one(s)]); s.label=n; kids.append(s)
b.export_step(b.Compound(label="gnss_enclosure",children=kids),str(O/"assembly.step"))
import vtk
from vtk.util.numpy_support import numpy_to_vtk, numpy_to_vtkIdTypeArray
import numpy as np
def actor(s,c,op=1,dz=0):
    v,t=s.tessellate(.04,.15); p=vtk.vtkPoints(); p.SetData(numpy_to_vtk(np.array([(q.X,q.Y,q.Z+dz) for q in v]),deep=1))
    ca=vtk.vtkCellArray(); t=np.array(t); ca.SetCells(len(t),numpy_to_vtkIdTypeArray(np.c_[np.full(len(t),3),t].astype(np.int64).ravel(),deep=1))
    d=vtk.vtkPolyData(); d.SetPoints(p); d.SetPolys(ca)
    nm=vtk.vtkPolyDataNormals(); nm.SetInputData(d); nm.SetFeatureAngle(25); nm.SplittingOn()
    m=vtk.vtkPolyDataMapper(); m.SetInputConnection(nm.GetOutputPort()); a=vtk.vtkActor(); a.SetMapper(m)
    pr=a.GetProperty(); pr.SetColor(*c); pr.SetOpacity(op); pr.SetAmbient(.25); pr.SetDiffuse(.75); pr.SetSpecular(.15); return a
G={"base":(.30,.36,.42),"lid":(.86,.87,.85),"cap":(.95,.55,.2),"key1":(.95,.55,.2),"key2":(.95,.55,.2),"key3":(.95,.55,.2)}
def mc(n):
    if n=="pcb":return(.08,.12,.1)
    if n.startswith("RF1") or n=="sma_nut" or n.startswith("lead"):return(.83,.66,.25)
    if n=="lcd":return(.1,.25,.65)
    if n=="lcd_pcb":return(.05,.3,.6)
    if n in("xh_plug","CN1","usb_plug"):return(.95,.95,.93)
    if n=="xh_wires":return(.75,.15,.12)
    if n=="battery_zone":return(.35,.6,.4)
    return(.45,.45,.48)
def shot(f,acts,pos,foc,par=52,up=(0,0,1),size=(1800,1200)):
    r=vtk.vtkRenderer(); r.SetBackground(1,1,1); [r.AddActor(a) for a in acts]
    w=vtk.vtkRenderWindow(); w.SetOffScreenRendering(1); w.SetSize(*size); w.SetMultiSamples(8); w.AddRenderer(r)
    k=vtk.vtkLightKit(); k.AddLightsToRenderer(r)
    c=r.GetActiveCamera(); c.SetPosition(*pos); c.SetFocalPoint(*foc); c.SetViewUp(*up); c.ParallelProjectionOn(); c.SetParallelScale(par); r.ResetCameraClippingRange(); w.Render()
    g=vtk.vtkWindowToImageFilter(); g.SetInput(w); g.ReadFrontBufferOff(); p=vtk.vtkPNGWriter(); p.SetFileName(str(O/f)); p.SetInputConnection(g.GetOutputPort()); p.Write()
P=lambda off={}: [actor(one(s),G[n],1,off.get(n,0)) for n,s in parts.items()]
M=lambda skip=(),dz=0:[actor(one(q),mc(n),1,dz) for n,q in mock.items() if n not in skip]
plugs=("usb_plug","sma_nut","xh_plug","xh_wires","battery_zone","dupont")
shot("view_front.png",P()+M(plugs),(190,-150,150),(42,25,0))
shot("view_top.png",P()+M(plugs),(42,25,300),(42,25,0),36,(0,1,0))
shot("view_right.png",P()+M(("dupont","battery_zone","usb_plug","sma_nut")),(300,25,0),(42,25,-1.5),24,size=(1800,1000))
shot("view_left_back.png",P()+M(plugs),(-120,170,110),(42,25,0))
up={"lid":48,"key1":26,"key2":26,"key3":26,"cap":62,"base":-34}
shot("view_exploded.png",P(up)+M(plugs[:4]+("dupont","battery_zone")),(190,-190,110),(42,25,4),76,size=(1500,1700))
def cut(s,y0=None,x0=None):
    q=s&ns["zbox"](-20,120,y0 if y0 is not None else -50,90,-60,60); return q
def sect(f,y):
    A=[]
    for n,s in list(parts.items())+[(n,q) for n,q in mock.items() if n not in("dupont",)]:
        try:
            q=cut(s,y)
            if q is None: continue
            for z in q.solids(): A.append(actor(z,G.get(n) or mc(n)))
        except Exception as e: print("sect",n,e)
    shot(f,A,(42,-300,-1),(42,25,-1),30)
sect("section_y12_7.png",12.7); sect("section_y29.png",29.0); sect("section_y5.png",5.0); sect("section_y3.png",3.0)
