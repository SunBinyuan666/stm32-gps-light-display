"""用本机 KiCad 自带 STEP 库（CC-BY-SA 4.0 + 例外条款）导出通用封装的 GLB"""
import subprocess,os,re,json,glob
from concurrent.futures import ThreadPoolExecutor
K='G:/KIcad/share/kicad/';CLI='G:/KIcad/bin/kicad-cli.exe'
M=dict(R0603=('Resistor_SMD','R_0603_1608Metric'),C0603=('Capacitor_SMD','C_0603_1608Metric'),L0603=('Inductor_SMD','L_0603_1608Metric'),LED0603=('LED_SMD','LED_0603_1608Metric'),
 SOT23=('Package_TO_SOT_SMD','SOT-23'),SOT235=('Package_TO_SOT_SMD','SOT-23-5'),SOD323=('Diode_SMD','D_SOD-323'),SOP8=('Package_SO','SOIC-8_3.9x4.9mm_P1.27mm'),LQFP48=('Package_QFP','LQFP-48_7x7mm_P0.5mm'),
 XTAL=('Crystal','Crystal_SMD_3225-4Pin_3.2x2.5mm'),USBC=('Connector_USB','USB_C_Receptacle_GCT_USB4105-xx-A_16P_TopMnt_Horizontal'),XH2=('Connector_JST','JST_XH_S2B-XH-A_1x02_P2.50mm_Horizontal'),
 HDR4=('Connector_PinHeader_2.54mm','PinHeader_1x04_P2.54mm_Vertical'),SOCK8=('Connector_PinSocket_2.54mm','PinSocket_1x08_P2.54mm_Vertical'))
os.makedirs('build/ki',exist_ok=True);os.makedirs('app/public/models',exist_ok=True)
def go(kv):
    k,(lib,n)=kv
    fp=glob.glob(K+f'footprints/{lib}.pretty/{n}.kicad_mod');pin1=None
    if fp:
        m=re.search(r'\(pad "1"[^(]*\(at ([-\d.]+) ([-\d.]+)',open(fp[0],encoding='utf8').read())
        if m:pin1=[float(m[1]),-float(m[2])]
    p=f'build/ki/{k}.kicad_pcb'
    open(p,'w').write(f'''(kicad_pcb (version 20240108) (generator "x") (general (thickness 1.2)) (paper "A4") (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))
 (gr_rect (start -20 -20) (end 20 20) (stroke (width 0.1) (type default)) (fill none) (layer "Edge.Cuts"))
 (footprint "{k}" (layer "F.Cu") (at 0 0) (property "Reference" "{k}" (at 0 0) (layer "F.SilkS")) (model "{K}3dmodels/{lib}.3dshapes/{n}.step" (offset (xyz 0 0 0)) (scale (xyz 1 1 1)) (rotate (xyz 0 0 0)))))''')
    r=subprocess.run([CLI,'pcb','export','glb','-f','--no-board-body','--user-origin','0x0mm','-o',f'app/public/models/{k}.glb',p],capture_output=True,text=True,encoding='utf8',errors='replace')
    return k,pin1,r.returncode,(r.stdout+r.stderr)[-120:].replace('\n',' '),os.path.getsize(f'app/public/models/{k}.glb') if os.path.exists(f'app/public/models/{k}.glb') else 0
with ThreadPoolExecutor(1) as ex:R=list(ex.map(go,M.items()))
for r in R:print(*r)
json.dump({r[0]:r[1] for r in R},open('app/public/models/pin1.json','w'))
