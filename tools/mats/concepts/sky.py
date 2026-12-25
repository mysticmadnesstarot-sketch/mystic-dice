from lib import *
BG='#16233d'; CR='#ece3cb'; GO='#c79a45'
# name: RA h, Dec deg, mag
S='''And1 .14 29.1 2.1|And2 .655 30.9 3.3|And3 1.16 35.6 2.1|And4 2.065 42.3 2.1|And5 .946 38.5 3.9|And6 .83 41.1 4.5|Peg1 23.08 15.2 2.5|Peg2 23.06 28.1 2.4|Peg3 .22 15.2 2.8|Peg4 21.74 9.9 2.4|Peg5 22.69 10.8 3.4|Peg6 22.17 6.2 3.5|Peg7 22.72 30.2 2.9|Peg8 22.12 25.3 3.8|Peg9 22.83 24.6 3.5
Cas1 .675 56.5 2.2|Cas2 .153 59.1 2.3|Cas3 .945 60.7 2.4|Cas4 1.43 60.2 2.7|Cas5 1.906 63.7 3.4|Cep1 21.31 62.6 2.4|Cep2 21.48 70.6 3.2|Cep3 23.66 77.6 3.2|Cep4 22.83 66.2 3.5|Cep5 22.18 58.2 3.4|Per1 3.405 49.9 1.8|Per2 3.136 41 2.1|Per3 3.08 53.5 2.9|Per4 3.715 47.8 3|Per5 3.964 40 2.9|Per6 3.90 31.9 2.8|Per7 2.845 55.9 3.8|Per8 3.98 35.8 4|Per9 3.086 38.8 3.4
Tri1 1.88 29.6 3.4|Tri2 2.16 35 3|Tri3 2.29 33.8 4|Ari1 2.12 23.5 2|Ari2 1.91 20.8 2.6|Ari3 1.89 19.3 3.9|Ari4 2.83 27.3 3.6
UMi1 2.53 89.26 2|UMi2 14.845 74.2 2.1|UMi3 15.345 71.8 3|UMi4 15.73 77.8 4.3|UMi5 16.29 75.8 5|UMi6 16.77 82 4.2|UMi7 17.54 86.6 4.4
UMa1 11.06 61.75 1.8|UMa2 11.03 56.4 2.4|UMa3 11.9 53.7 2.4|UMa4 12.26 57 3.3|UMa5 12.9 55.96 1.8|UMa6 13.4 54.9 2.2|UMa7 13.79 49.3 1.9|UMa8 8.505 60.7 3.4|UMa9 9.525 63 3.7|UMa10 9.85 59 3.8|UMa11 9.55 51.7 3.2|UMa12 8.99 48 3.1|UMa13 9.06 47.2 3.6|UMa14 11.16 44.5 3|UMa15 10.37 41.5 3.1|UMa16 10.28 42.9 3.5|UMa17 11.31 33.1 3.5|UMa18 11.3 31.5 3.8
Dra1 14.07 64.4 3.7|Dra2 12.56 69.8 3.9|Dra3 11.52 69.3 3.8|Dra4 15.415 59 3.3|Dra5 16.03 58.6 4|Dra6 16.4 61.5 2.7|Dra7 17.15 65.7 3.2|Dra8 18.35 72.7 3.6|Dra9 19.8 70.3 3.8|Dra10 19.21 67.7 3.1|Dra11 17.89 56.9 3.7|Dra12 17.94 51.5 2.2|Dra13 17.51 52.3 2.8|Dra14 17.54 55.2 4.9
Aur1 5.278 46 .1|Aur2 5.99 44.9 1.9|Aur3 5.995 37.2 2.6|Aur4 4.95 33.2 2.7|Aur5 5.03 43.8 3|Aur6 5.11 41.2 3.2|Tau1 4.6 16.5 .9|Tau2 5.438 28.6 1.7|Tau3 5.627 21.1 3|Tau4 4.477 15.9 3.4|Tau5 4.33 15.6 3.6|Tau6 4.38 17.5 3.8|Tau7 4.476 19.2 3.5|Tau8 4.01 12.5 3.5|Tau9 3.79 24.1 2.9|Tau10 3.45 9.7 3.7|Tau11 3.77 24.3 3.6|Tau12 3.82 24 3.6|Tau13 3.75 24.1 3.7|Tau14 3.763 24.4 4.3
Ori1 5.92 7.4 .5|Ori2 5.242 -8.2 .1|Ori3 5.418 6.35 1.6|Ori4 5.6 -1.2 1.7|Ori5 5.68 -1.9 1.8|Ori6 5.533 -.3 2.2|Ori7 5.796 -9.7 2.1|Ori8 5.59 9.9 3.4|Ori9 5.59 -5.9 2.8|Ori10 4.83 7 3.2|Ori11 4.844 5.6 3.7|Ori12 4.904 2.4 3.7|Ori13 4.84 8.9 4.4|Ori14 6.04 9.6 4.1|Ori15 6.2 14.2 4.4|Ori16 5.9 20.3 4.4|Ori17 6.06 20.1 4.6
Gem1 7.577 31.9 1.6|Gem2 7.755 28 1.1|Gem3 6.63 16.4 1.9|Gem4 6.38 22.5 2.9|Gem5 6.73 25.1 3|Gem6 7.335 22 3.5|Gem7 7.07 20.6 4|Gem8 6.755 12.9 3.4|Gem9 7.3 16.5 3.6|Gem10 6.25 22.5 3.3|Gem11 7.185 30.2 4.4
CMa1 6.752 -16.7 -1.5|CMa2 6.378 -18 2|CMa3 6.977 -29 1.5|CMa4 7.14 -26.4 1.8|CMa5 7.4 -29.3 2.4|CMa6 7.05 -23.8 3|CMa7 6.34 -30 3|CMi1 7.655 5.2 .4|CMi2 7.45 8.3 2.9|Lep1 5.545 -17.8 2.6|Lep2 5.47 -20.8 2.8|Lep3 5.09 -22.4 3.2|Lep4 5.215 -16.2 3.3|Lep5 5.74 -22.4 3.6|Lep6 5.78 -14.8 3.5|Col1 5.66 -34.1 2.6
Leo1 10.14 12 1.4|Leo2 11.818 14.6 2.1|Leo3 10.333 19.8 2|Leo4 11.235 20.5 2.6|Leo5 11.237 15.4 3.3|Leo6 10.122 16.8 3.5|Leo7 10.278 23.4 3.4|Leo8 9.764 23.8 3|Leo9 9.88 26 3.9|Cnc1 8.745 18.2 3.9|Cnc2 8.72 21.5 4.7|Cnc3 8.275 9.2 3.5|Cnc4 8.975 11.9 4.2|Cnc5 8.778 28.8 4
Hya1 9.46 -8.7 2|Hya2 8.78 6.4 3.4|Hya3 8.923 5.9 3.1|Hya4 8.63 5.7 4.1|Hya5 9.24 2.3 3.9|Hya6 9.664 -1.1 3.9|Hya7 10.176 -12.4 3.6|Hya8 10.435 -16.8 3.8|Hya9 10.827 -16.2 3.1|Hya10 11.55 -31.9 3.5|Hya11 13.315 -23.2 3|Hya12 14.106 -26.7 3.3|Crt1 11.32 -14.8 3.6|Crt2 10.996 -18.3 4.1|Crv1 12.263 -17.5 2.6|Crv2 12.573 -23.4 2.6|Crv3 12.498 -16.5 2.9|Crv4 12.169 -22.6 3
Vir1 13.42 -11.2 1|Vir2 12.694 -1.4 2.7|Vir3 13.036 11 2.8|Vir4 12.926 3.4 3.4|Vir5 13.578 -.6 3.4|Vir6 11.845 1.8 3.6|Vir7 12.332 -.7 3.9|Vir8 13.166 -5.5 4.4|Vir9 14.027 1.5 4.3|Vir10 14.77 1.9 3.7|Boo1 14.261 19.2 -.1|Boo2 14.75 27.1 2.4|Boo3 13.911 18.4 2.7|Boo4 14.535 38.3 3|Boo5 15.032 40.4 3.5|Boo6 15.258 33.3 3.5|Boo7 14.53 30.4 3.6|Boo8 14.685 13.7 3.8|CVn1 12.934 38.3 2.9|CVn2 12.562 41.4 4.3|Com1 13.17 27.9 4.3|Com2 13.166 17.5 4.3|Com3 12.45 28.3 4.4
CrB1 15.578 26.7 2.2|CrB2 15.464 29.1 3.7|CrB3 15.55 31.4 4.1|CrB4 15.712 26.3 3.8|CrB5 15.826 26.1 4.6|CrB6 15.96 26.9 4.1|Lib1 14.848 -16 2.8|Lib2 15.283 -9.4 2.6|Lib3 15.592 -14.8 3.9|Lib4 15.068 -25.3 3.3
Sco1 16.49 -26.4 1|Sco2 16.09 -19.8 2.6|Sco3 16.005 -22.6 2.3|Sco4 15.98 -26.1 2.9|Sco5 16.35 -25.6 2.9|Sco6 16.6 -28.2 2.8|Sco7 16.836 -34.3 2.3|Sco8 16.864 -38 3
Ser1 15.738 6.4 2.6|Ser2 15.58 10.5 3.8|Ser3 15.77 15.4 3.7|Ser4 15.94 15.7 3.9|Ser5 15.81 18.1 4.1|Ser6 15.847 4.5 3.7|Ser7 15.827 -3.4 3.5|Oph1 17.582 12.6 2.1|Oph2 17.172 -15.7 2.4|Oph3 16.24 -3.7 2.7|Oph4 16.305 -4.7 3.2|Oph5 16.62 -10.6 2.6|Oph6 17.725 4.6 2.8|Oph7 16.96 9.4 3.2|Oph8 17.8 2.7 3.7
Her1 16.504 21.5 2.8|Her2 16.688 31.6 2.8|Her3 17.25 24.8 3.1|Her4 17.25 36.8 3.2|Her5 16.715 38.9 3.5|Her6 17.005 30.9 3.9|Her7 17.244 14.4 3.3|Her8 16.365 19.2 3.7|Her9 17.774 27.7 3.4|Her10 17.94 37.3 3.9|Her11 17.66 46 3.8|Her12 16.57 42.4 4.2|Her13 16.33 46.3 3.9|Her14 17.51 26.1 4.4
Lyr1 18.616 38.8 0|Lyr2 18.834 33.4 3.5|Lyr3 18.982 32.7 3.2|Lyr4 18.746 37.6 4.3|Lyr5 18.908 36.9 4.2|Cyg1 20.69 45.3 1.2|Cyg2 19.512 28 3|Cyg3 20.37 40.3 2.2|Cyg4 20.77 34 2.5|Cyg5 19.75 45.1 2.9|Cyg6 21.216 30.2 3.2|Cyg7 19.94 35.1 3.9|Cyg8 19.495 51.7 3.8|Cyg9 19.285 53.4 3.8
Aql1 19.846 8.9 .8|Aql2 19.77 10.6 2.7|Aql3 19.92 6.4 3.7|Aql4 19.09 13.9 3|Aql5 19.425 3.1 3.4|Aql6 19.1 -4.9 3.4|Aql7 20.19 -.8 3.2|Sge1 19.668 18 4.4|Sge2 19.789 18.5 3.8|Sge3 19.979 19.5 3.5|Sge4 19.684 17.5 4.4|Del1 20.66 15.9 3.8|Del2 20.625 14.6 3.6|Del3 20.777 16.1 3.9|Del4 20.724 15.1 4.4|Del5 20.554 11.3 4
Sgr1 18.403 -34.4 1.8|Sgr2 18.92 -26.3 2|Sgr3 19.04 -29.9 2.6|Sgr4 18.35 -29.8 2.7|Sgr5 18.466 -25.4 2.8|Sgr6 18.761 -27 3.2|Sgr7 19.115 -27.7 3.3|Sgr8 18.097 -30.4 3|Sgr9 19.163 -21 2.9|Sgr10 18.23 -21.1 3.8
Cap1 20.35 -14.8 3|Cap2 20.294 -12.5 3.6|Cap3 21.784 -16.1 2.9|Cap4 21.668 -16.7 3.7|Cap5 21.37 -16.8 4.3|Cap6 21.444 -22.4 3.7|Cap7 20.863 -26.9 4.1|Cap8 20.768 -25.3 4.1|Aqr1 22.096 -.3 3|Aqr2 21.526 -5.6 2.9|Aqr3 22.36 -1.4 3.8|Aqr4 22.48 0 3.7|Aqr5 22.59 -.1 4|Aqr6 22.91 -15.8 3.3|Aqr7 22.877 -7.6 3.7|Aqr8 20.795 -9.5 3.8|Aqr9 23.158 -21.2 3.7|PsA1 22.96 -29.6 1.2
Psc1 1.525 15.3 3.6|Psc2 1.757 9.2 4.3|Psc3 2.034 2.8 3.8|Psc4 1.69 5.5 4.4|Psc5 1.05 7.9 4.3|Psc6 .81 7.6 4.4|Psc7 23.99 6.9 4|Psc8 23.67 5.6 4.1|Psc9 23.466 6.4 4.3|Psc10 23.286 3.3 3.7|Psc11 23.45 1.3 4.9|Psc12 23.7 1.8 4.5|Psc13 1.32 27.3 4.5|Psc14 1.19 30.1 4.5|Psc15 1.23 24.6 4.7
Cet1 .726 -18 2|Cet2 3.038 4.1 2.5|Cet3 2.32 -3 3|Cet4 1.143 -10.2 3.4|Cet5 1.4 -8.2 3.6|Cet6 1.857 -10.3 3.7|Cet7 1.734 -15.9 3.5|Cet8 .324 -8.8 3.6|Cet9 2.722 3.2 3.5|Cet10 2.658 .3 4.1|Cet11 2.47 8.5 4.3|Cet12 2.75 10.1 4.3
Eri1 5.13 -5.1 2.8|Eri2 3.967 -13.5 3|Eri3 3.72 -9.8 3.5|Eri4 3.55 -9.5 3.7|Eri5 4.6 -3.4 3.9|Eri6 4.2 -6.8 4|Eri7 4.3 -33.8 3.6|Eri8 4.593 -30.6 3.8|Eri9 3.03 -23.6 4.1|Eri10 2.94 -8.9 3.9|Lyn1 9.35 34.4 3.1|LMi1 10.89 34.2 3.8|Lac1 22.52 50.3 3.8|Sct1 18.587 -8.2 3.9|Mon1 7.69 -9.6 3.9|Mon2 6.25 -6.3 4|Mon3 6.48 -7 3.8|Pup1 8.06 -40 2.2|Pup2 8.126 -24.3 2.8|Pup3 7.82 -24.9 3.3|Cen1 14.11 -36.4 2.1|Lup1 15.35 -36.3 3.6'''
st={}
for t in S.replace('\n','|').split('|'):
    n,a,d,m=t.split(); st[n]=(float(a),float(d),float(m))
LN='''And1 And2 And3 And4|And3 And5 And6|And1 Peg2 Peg1 Peg3 And1|Peg1 Peg5 Peg6 Peg4|Peg2 Peg7|Peg2 Peg9 Peg8|Cas2 Cas1 Cas3 Cas4 Cas5|Cep1 Cep2 Cep3 Cep4 Cep5 Cep1|Cep2 Cep4|Per7 Per3 Per1 Per4 Per5 Per8 Per6|Per1 Per2 Per9|Tri1 Tri2 Tri3 Tri1|Ari4 Ari1 Ari2 Ari3|UMi1 UMi7 UMi6 UMi4 UMi2 UMi3 UMi5 UMi4|UMa1 UMa2 UMa3 UMa4 UMa1|UMa4 UMa5 UMa6 UMa7|UMa1 UMa9 UMa8 UMa10 UMa2|UMa10 UMa11 UMa12|UMa11 UMa13|UMa3 UMa14 UMa15|UMa14 UMa17 UMa18|Dra3 Dra2 Dra1 Dra4 Dra5 Dra6 Dra7 Dra8 Dra9 Dra10 Dra11 Dra12 Dra13 Dra14 Dra11|Aur1 Aur2 Aur3 Tau2 Aur4 Aur6 Aur1|Tau2 Tau7 Tau6 Tau5 Tau4 Tau1 Tau3|Tau5 Tau8 Tau10|Ori1 Ori5 Ori4 Ori6 Ori3 Ori1|Ori5 Ori7 Ori2 Ori6|Ori1 Ori8 Ori3|Ori1 Ori14 Ori15 Ori17 Ori16|Ori3 Ori10 Ori11 Ori12|Ori10 Ori13|Ori4 Ori9|Gem1 Gem11 Gem5 Gem4 Gem10|Gem2 Gem6 Gem7 Gem3|Gem6 Gem9 Gem8|Gem1 Gem2|CMa2 CMa1 CMa6 CMa4 CMa5|CMa4 CMa3 CMa7|CMi1 CMi2|Lep3 Lep4 Lep1 Lep2 Lep3|Lep1 Lep6|Lep2 Lep5|Leo1 Leo6 Leo3 Leo7 Leo9 Leo8|Leo3 Leo4 Leo2 Leo5 Leo1|Leo4 Leo5|Cnc5 Cnc2 Cnc1 Cnc4|Cnc1 Cnc3|Hya4 Hya2 Hya3 Hya5 Hya6 Hya1 Hya7 Hya8 Hya9 Hya10 Hya11 Hya12|Hya4 Hya3|Crv1 Crv3 Crv2 Crv4 Crv1|Vir6 Vir7 Vir2 Vir4 Vir3|Vir2 Vir8 Vir1|Vir4 Vir5 Vir1|Vir5 Vir9 Vir10|Boo3 Boo1 Boo2 Boo6 Boo5 Boo4 Boo7 Boo1 Boo8|CVn1 CVn2|Com3 Com1 Com2|CrB3 CrB2 CrB1 CrB4 CrB5 CrB6|Lib3 Lib2 Lib1 Lib4|Sco2 Sco3 Sco4|Sco3 Sco5 Sco1 Sco6 Sco7|Ser3 Ser5 Ser4 Ser3 Ser2 Ser1 Ser6 Ser7 Oph3 Oph4 Oph5 Oph2|Oph3 Oph7 Oph1 Oph6 Oph2|Her5 Her2 Her6 Her4 Her5|Her2 Her1 Her8|Her6 Her3 Her14 Her9|Her4 Her10 Her11|Her5 Her12 Her13|Lyr1 Lyr4 Lyr2 Lyr3 Lyr5 Lyr4|Cyg1 Cyg3 Cyg7 Cyg2|Cyg6 Cyg4 Cyg3 Cyg5 Cyg8 Cyg9|Aql2 Aql1 Aql3|Aql4 Aql1 Aql5 Aql6|Aql1 Aql7|Sge1 Sge2 Sge3|Sge4 Sge2|Del5 Del2 Del1 Del3 Del4 Del2|Sgr8 Sgr4 Sgr5 Sgr6 Sgr4|Sgr4 Sgr1 Sgr3 Sgr6 Sgr2 Sgr7 Sgr3|Sgr5 Sgr10|Cap2 Cap1 Cap8 Cap7 Cap6 Cap3 Cap4 Cap5 Cap1|Aqr8 Aqr2 Aqr1 Aqr3 Aqr4 Aqr5 Aqr7 Aqr6 Aqr9|Psc14 Psc15 Psc13 Psc14|Psc15 Psc1 Psc2 Psc3 Psc4 Psc5 Psc6 Psc7 Psc8 Psc9 Psc10 Psc11 Psc12 Psc7|Cet8 Cet1 Cet7 Cet6 Cet5 Cet4 Cet8|Cet6 Cet3 Cet10 Cet9 Cet2 Cet12 Cet11 Cet9|Eri1 Eri5 Eri6 Eri2 Eri3 Eri4 Eri10|Eri2 Eri9'''
R0=868; DM=-34.; K=R0/(90-DM); OFF=math.radians(90+8)
def pr(ra,dec):
    a=np.radians(np.asarray(ra,float)*15)+OFF; r=K*(90-np.asarray(dec,float)); return np.stack([r*np.cos(a),r*np.sin(a)],-1)
c=Cloth('night-sky',BG)
disc=RR<R0
dec=90-RR/K; ra=TH-OFF
gp=math.radians(192.86); gd=math.radians(27.13); d=np.radians(dec)
sb=np.sin(d)*math.sin(gd)+np.cos(d)*math.cos(gd)*np.cos(ra-gp); b=np.degrees(np.arcsin(np.clip(sb,-1,1)))
l=np.degrees(np.arctan2(np.cos(d)*np.sin(ra-gp),np.sin(d)*math.cos(gd)-np.cos(d)*math.sin(gd)*np.cos(ra-gp))); l=(122.93-l)%360; lc=np.where(l>180,l-360,l)
sc=.45+.55*np.exp(-(lc/75)**2)
n1=noise(150,4,4); n2=noise(60,5,3)
wid=6.5+6*np.exp(-(lc/45)**2)
mw=np.exp(-((b+5*n1)/wid)**2)*sc*(1+.9*n1+.5*n2)
rift=np.exp(-((b-2-6*n1)/3.0)**2)*ss(-25,5,lc)*(1-ss(72,92,lc))
mw=np.clip(mw*(1-.95*rift),0,1)*disc
SP={n:pr(a,dd) for n,(a,dd,m) in st.items() if dd>DM+1.5}
halo=np.ones((N,N))
def clear(x,y,r):
    m=np.hypot(GX-x,GY-y)<r; halo[m]=0
def sr(m): return max(3.6,17*10**(-.105*m)+ (4 if m<1 else 0))
for n,p in SP.items(): clear(*p,sr(st[n][2])*1.35+5)
c.add(stipple((mw*1.7)*halo,420000,1.5,3.9),CR)
ah=engrave(rings(0,0,30,R0-4,11),(np.where(disc,.12+.13*(1+noise(330,77,2))*ss(250,850,RR),0)*(1-ss(.04,.3,mw)))*halo,11,lo=.03); c.add(ah,'#4b628a')
# engraved darkness outside the milky way: very fine declination circles + hour lines
c.add([circle(0,0,K*(90-q),1.6 if q else 3.4,jit=.1) for q in (75,60,45,30,15,0,-15)],'#6d83a8')
for h in range(24):
    p=pr([h]*2,[84 if h%6 else 90,DM]); c.add(ribbon(np.linspace(p[0],p[1],60),1.5,jit=.1),'#6d83a8')
# ecliptic as an alternating gold scale
lam=np.radians(np.arange(0,361,1.)); e=math.radians(23.44)
ed=np.degrees(np.arcsin(np.sin(e)*np.sin(lam))); er=np.degrees(np.arctan2(np.cos(e)*np.sin(lam),np.cos(lam)))/15
E=pr(er,ed); T_=np.gradient(E,axis=0); T_[0]=T_[-1]=E[1]-E[-2]; T_/=np.hypot(*T_.T)[:,None]; NN=np.c_[-T_[:,1],T_[:,0]]
c.add([ribbon(E+NN*q,w) for q,w in((-10,3),(10,3))],GO)
c.add([poly(np.vstack([E[i:i+6]+NN[i:i+6]*7,(E[i:i+6]-NN[i:i+6]*7)[::-1]])) for i in range(0,360,10)],GO)
def ap(k): return pr([k[0]],[k[1]])[0]
L=[]
for g in LN.split('|'):
    q=g.split()
    for a,b_ in zip(q,q[1:]):
        if a not in SP or b_ not in SP: continue
        A,B=SP[a],SP[b_]; v=B-A; Ln=np.hypot(*v); ra_=sr(st[a][2])+7; rb=sr(st[b_][2])+7
        if Ln>ra_+rb+4 and Ln<560: L.append(ribbon(np.linspace(A+v/Ln*ra_,B-v/Ln*rb,8),3.4,(.15,.15)))
c.add(L,CR)
SB=[];SG=[]
for n,p in SP.items():
    m=st[n][2]; r=sr(m)
    c_=SB
    if m<1.35:
        SG.append(star(*p,r*1.75,8,.36)); 
    elif m<2.3: SB.append(star(*p,r*1.55,8,.42))
    elif m<3.3: SB.append(star(*p,r*1.4,6,.5))
    else: SB.append(dot(*p,r*.85))
c.add([dot(*SP[n],sr(st[n][2])*1.75+4) for n in SP if st[n][2]<2.3],BG); c.add(SB,CR); c.add(SG,GO)
c.add([dot(*SP[n],sr(st[n][2])*.42) for n in SP if st[n][2]<1.35],BG)
# rim: graduated ring, 24 hours, 365 days
c.add(circle(0,0,R0+4,8)+circle(0,0,R0+22,2.5)+circle(0,0,R0+66,2.5)+circle(0,0,R0+82,3)+circle(0,0,R0+100,9),CR)
tk=[]
for i in range(365):
    a=i/365*2*math.pi+OFF; r1=R0+(38 if i%5 else 46 if i%10 else 56); tk.append(ribbon(np.linspace([math.cos(a)*(R0+22),math.sin(a)*(R0+22)],[math.cos(a)*r1,math.sin(a)*r1],4),2.6,jit=0))
c.add(tk,CR)
g=[]
for i in range(48):
    a0=i/48*2*math.pi+OFF; aa=np.linspace(a0,a0+math.pi/48,8)
    g.append(poly(np.vstack([np.c_[(R0+79)*np.cos(aa),(R0+79)*np.sin(aa)],np.c_[(R0+69)*np.cos(aa),(R0+69)*np.sin(aa)][::-1]])))
c.add(g,GO)
# four points: full moon above, sun below, waxing and waning at the sides; clouds of engraving behind
out=(RR>R0+112)&dia(64)
P4=[(0,-1172,118),(0,1172,96),(-1172,0,112),(1172,0,112)]
for x,y,r in P4: out&=np.hypot(GX-x,GY-y)>r+14
cl=noise(210,21,3); w=.5+.5*np.sin(GY/30+7*cl); tone=np.where(out,.10+.62*w**2,0)
c.add(engrave(rings(0,0,R0+118,1420,10.5,24*cl),tone,10.5,lo=.05),CR)
def moon(x,y,r,ph):
    dx,dy=(GX-x)/r,(GY-y)/r; q=np.hypot(dx,dy); z=np.sqrt(np.clip(1-q*q,0,1)); H=z*r*.5; rs=np.random.RandomState(8)
    for i in range(34):
        a,b=rs.uniform(-.85,.85,2); s=rs.uniform(.05,.2)*(1.2 if i<6 else .6); e=np.hypot(dx-a,dy-b)/s; H+=r*.10*s/.1*(np.exp(-((e-1)/.28)**2)-.8*np.exp(-(e/.8)**4))*(q<1)*.6
    mr=noise(100,31,3); sh=shade(H,1.1,-.5,-.6,.8)*(1-.55*ss(.05,.5,mr+.1))
    lit=1. if ph==0 else ss(-.06,.10,ph*dx-.18*0+0*z)
    t=np.where(q<1,np.clip(sh*lit*1.15,0,.95)+.10,0)
    c.add(engrave(lines(-.35,5.6,H,.35),t,5.6,lo=.06,hi=.95,jit=.02),CR); c.add(circle(x,y,r+1,4)+circle(x,y,r+13,2),CR)
moon(0,-1172,116,0); moon(-1172,0,108,1); moon(1172,0,108,-1)
def sun(x,y,r):
    c.add(circle(x,y,r*.60,5),GO)
    for i in range(32):
        a=i*math.pi/16
        if i%2==0:
            P=[(x+math.cos(a+s)*q,y+math.sin(a+s)*q) for s,q in((-.09,r*.66),(0,r*1.12),(.09,r*.66))]; c.add(poly(P),GO)
        else:
            t=np.linspace(0,1,16); q=r*(.66+.44*t); aa=a+.07*np.sin(t*7); c.add(ribbon(np.c_[x+q*np.cos(aa),y+q*np.sin(aa)],r*.09,(0,.9)),CR)
    q=np.hypot(GX-x,GY-y); H=np.sqrt(np.clip(1-(q/(r*.56))**2,0,1))*r*.35; t=np.where(q<r*.56,np.clip(shade(H,1),.1,.93),0); c.add(engrave(rings(x-r*.12,y-r*.12,3,r,5.4),t,5.4,jit=.02),GO)
sun(0,1172,116)
c.add(frame(24,9)+frame(40,2.5)+frame(60,4.5),CR)
c.add([dot(*edge(k,s,50)[0],3.6) for k in range(4) for s in np.arange(-960,961,24)],GO)
c.save(300)
