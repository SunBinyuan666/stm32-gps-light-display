# Fit check: mock PCB + parts from the data pack, module from the video fit, mating plugs are typical sizes.
C={"BT1":[32.79,34.43,48.17,48.63,4.1],"BUZZER1":[5.02,8.58,14.03,17.59,6.0],"CN1":[72.46,8.95,79.56,16.45,5.95],"H1":[9.4,46.5,19.56,49.0,8.8],"LED1":[30.31,47.48,31.91,48.28,.6],"LED2":[5.84,37.27,8.24,38.07,.5],"LED3":[5.81,40.85,8.21,41.65,.5],"LED4":[5.81,44.28,8.21,45.08,.5],"P1":[1.8,16.64,4.2,37.36,8.5],"C13":[5.19,18.63,5.99,20.23,.8],"R9":[9.41,37.27,11.01,38.07,.45],"R10":[9.39,40.85,10.99,41.65,.45],"R11":[9.39,44.28,10.99,45.08,.45],"R13":[58.31,19.67,63.41,23.98,6.0],"RST1":[12,2,18,8,3.45],"SW1":[28.67,2,34.67,8,3.45],"SW2":[45.33,2,51.33,8,3.45],"SW3":[62,2,68,8,3.45],"U2":[55.46,12.39,57.06,15.29,1.45],"U4":[31.43,23.17,38.42,30.17,1.6],"USB1":[74.1,20.55,81.45,29.45,3.16],"U3":[64.22,26.51,68.12,31.41,1.75],"CN2":[56.37,36.35,66.08,46.45,2.6],"Q1":[67.68,10.87,68.98,13.77,1.1]}
P_HOLES=[(3,47),(77,47),(3,3),(77,3)]
P_SW=[("RST1",15.0),("SW1",31.667),("SW2",48.333),("SW3",65.0)]
def mock(T):
    m={}
    b=rbox(0,-T,0)
    for x,y in P_HOLES: b=b-cyl(x,y,1.6002,-T-1,1)
    m["pcb"]=b
    for r,(x0,y0,x1,y1,h) in C.items(): m[r]=zbox(x0,x1,y0,y1,0,h)
    for r,x in P_SW: m[r+"_btn"]=cyl(x,5.0,1.75,3.45,4.3)
    m["RF1_body"]=zbox(72.95,78.95,37,43,0,9.5)
    m["RF1_thread"]=Pos(83.2,40.005,6.4)*Rot(0,90,0)*Cylinder(3.1,8.5)
    # leads below the board, untrimmed, 1.8 dia solder cones as cylinders
    for i,(x,y,l) in enumerate([(7.025,13.081,5),(12.025,13.081,5),(75.946,40.005,3.5),(78.496,37.455,3.5),(78.496,42.555,3.5),(73.396,42.555,3.5),(73.396,37.455,3.5),(72.136,13.95,3.6),(72.136,11.45,3.6),(3,18.11,3.4),(3,35.89,3.4),(10.668,47.752,3.2),(18.288,47.752,3.2)]):
        m[f"lead{i}"]=cyl(x,y,.9,-l,-T+.0)
    # LCD module: plane tilt from fit, PCB 1.6, LCD 2.0 on top
    a=[(.9,42.2),(38.7,42.95),(39.3,12.75),(1.7,11.75)]
    zt=lambda x,y:12.3+.0396*(x-3)-.0066*(y-27)
    def slab(p,o0,o1): return loft([make_face(Polyline(*[(x,y,zt(x,y)+o) for x,y in p],close=True)) for o in (o0,o1)])
    m["lcd_pcb"]=slab(a,-1.6,0)
    m["lcd"]=slab([(6.7,42.3),(32.8,42.6),(33.3,16.7),(7.4,15.2)],0,2.0)
    m["lcd_solder"]=zbox(2,4,17,37,12.3,14)
    # plugs
    m["usb_plug"]=extrude(Plane(origin=(81.45,25.0,1.58),x_dir=(0,1,0),z_dir=(1,0,0))*RectangleRounded(12.35,6.5,2.5),24)
    m["sma_nut"]=Pos(87.0,40.005,6.4)*Rot(0,90,0)*Cylinder(4.62,9)
    m["xh_plug"]=zbox(79.56,82.6,12.7-3.9,12.7+3.9,.3,6.3)
    m["xh_wires"]=zbox(82.6,88.0,12.7-2.5,12.7+2.5,-6,5)
    m["battery_zone"]=zbox(8.2,71.8,0,50,FLOOR_Z,FLOOR_Z+13)
    m["dupont"]=zbox(14.478-5.2,14.478+5.2,47.752-1.35,47.752+1.35,2.6,17)
    return m
def vol(a,b):
    r=a&b      # a failed boolean raises: it must not be mistaken for "no hit"
    return 0 if r is None else (r.volume if hasattr(r,"volume") else sum(s.volume for s in r))
def assemble(T,press=0):
    parts={"base":Pos(0,0,PCB_T-T)*base,"lid":lid,"cap":Pos(H1_C[0],H1_C[1],TOP_Z+1)*Rot(180,0,0)*cap}   # base follows the PCB bottom
    for i,x in enumerate(KEYS): parts[f"key{i+1}"]=Pos(x,KEY_Y,SW_TOP-press)*key
    return parts
def run_check(T):
    parts=assemble(T); M=mock(T); B=parts["base"]
    hits=[(p,n,round(v,2)) for p,s in parts.items() for n,q in M.items() if not(p=="cap" and n=="dupont") for v in [vol(s,q)] if v>.005]
    names=list(parts)
    self_=[(a,b,round(v,2)) for i,a in enumerate(names) for b in names[i+1:] for v in [vol(parts[a],parts[b])] if v>.005]
    print("T",T,"part-vs-mock:",hits,"part-vs-part:",self_)
    print("  min gaps:",{n:round(min(B.distance_to(q),lid.distance_to(q)),2) for n,q in M.items() if n in("LED4","RF1_body","RF1_thread","sma_nut","usb_plug","USB1","CN1","xh_plug","lcd","lcd_pcb","lcd_solder","BUZZER1","R13","P1","H1","lead4","xh_wires")})
    # board parts and battery against each other
    n1=[n for n in M if not n.startswith("lead") and n not in("pcb","lcd_solder","P1")]
    lcd=[(a,n,round(v,2)) for a in("lcd_pcb","lcd") for n in n1 if n not in("lcd","lcd_pcb") for v in [vol(M[a],M[n])] if v>.005]
    print("  LCD vs board parts:",lcd,"free height under leads:",{n:round(BATTERY_H+q.bounding_box().min.Z+T,2) for n,q in M.items() if n.startswith("lead")})
    assert not hits and not self_ and not lcd
    return parts,M
def press_check():
    # KH-6X6X4.3H drawing: travel 0.3 +/- 0.1, cover rivets at 3.45
    M=mock(PCB_T); parts=assemble(PCB_T,.4)
    r=[(k,n,round(v,3)) for k in("key1","key2","key3") for n in("SW1","SW2","SW3","pcb") for v in [vol(parts[k],M[n])] if v>.005]+[(k,"lid",v) for k in("key1","key2","key3") for v in [vol(parts[k],lid)] if v>.005]
    print("keys fully pressed 0.4:",r,"flange to switch cover",round(min(parts[k].distance_to(M[s]) for k,s in(("key1","SW1"),("key2","SW2"),("key3","SW3"))),2)); assert not r
def path_check():
    # lid lowered / base raised over a board that already carries the screen and the battery plug
    M=mock(PCB_T); bad=[]
    for d in(.5,1,2,3,5,8,12,16,20):
        for nm,s in(("lid",Pos(0,0,d)*lid),("base",Pos(0,0,-d)*base)):
            bad+=[(nm,d,n) for n,q in M.items() if n not in("usb_plug","sma_nut","dupont","battery_zone") and vol(s,q)>.005]
    print("assembly path, plug already in CN1:",bad); assert not bad
def sight_check():
    # straight lines from each LED top to the outside, tested against lid, base and board parts
    from math import cos,sin,tan,radians
    M=mock(PCB_T); res={}
    for n,(x,y,z),ax in(("LED1",(31.115,47.879,.62),"Y"),("LED2",(7.036,37.668,.52),"X"),("LED3",(7.010,41.250,.52),"X"),("LED4",(7.010,44.679,.52),"X")):
        obs=[lid,base]+[q for k,q in M.items() if k in("P1","lcd_pcb","lcd","lcd_solder","H1","LED1","LED2","LED3","LED4")and k!=n]
        ok=[]
        for el in range(15,71,5):
            for az in(-30,-20,-10,0,10,20,30):
                c,s=cos(radians(az)),sin(radians(az)); d=(s,c,tan(radians(el))) if ax=="Y" else(-c,s,tan(radians(el)))
                e=Edge.make_line((x,y,z),(x+14*d[0],y+14*d[1],z+14*d[2]))
                if all(e.distance_to(o)>.05 for o in obs): ok.append((el,az))
        res[n]=ok
    print("LED sight lines (elevation, azimuth):",res); assert all(res.values())
