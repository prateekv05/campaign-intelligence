"""Deterministic synthetic data for Summit Motors (fictional). Stdlib only."""
import csv, random, datetime as dt, pathlib
R = random.Random(42)
OUT = pathlib.Path(__file__).resolve().parent.parent / "data"
OUT.mkdir(exist_ok=True)
MONTHS = [6,7,8,9,10,11]
MODELS = ["Ridge SUV","Metro Sedan","Hauler Pickup","Volt EV"]
# id, name, channel, monthly_spend, leads, p_qual, p_appt, p_show, p_sale
C = [
 ("C01","Brand Search","Google Ads",9000,120,.62,.55,.72,.34),
 ("C02","SUV Model Search","Google Ads",16000,130,.55,.50,.70,.28),
 ("C03","Used Inventory Search","Google Ads",12000,110,.50,.48,.68,.27),
 ("C04","Broad Match Prospecting","Google Ads",7000,60,.34,.40,.62,.18),
 ("C05","Retargeting","Meta Ads",8000,70,.48,.46,.66,.24),
 ("C06","Lead Form Offers","Meta Ads",10000,140,.28,.35,.58,.18),
 ("C07","Organic Search Program","SEO",8000,95,.56,.50,.70,.28),
 ("C08","Marketplace Listings","Third-Party Listings",10000,105,.45,.45,.65,.24),
]
def write(name, rows):
    with open(OUT/f"{name}.csv","w",newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
def days(m):
    d = dt.date(2026,m,1)
    while d.month == m:
        yield d; d += dt.timedelta(1)

campaigns=[dict(campaign_id=c[0],campaign_name=c[1],channel=c[2]) for c in C]
spend=[];sessions=[];leads=[];appts=[];sales=[];inv=[]
ln=an=sn=0
for m in MONTHS:
    ds=list(days(m))
    for cid,name,ch,sp,nl,pq,pa,ps,pc in C:
        sp*=R.uniform(.97,1.03); nl=round(nl*R.uniform(.94,1.06))
        if m==11:                      # planted November changes
            if ch=="Google Ads": sp*=1.18
            if cid=="C04": sp*=1.35; nl=round(nl*2.3); pq*=.45; pc*=.7
            if cid=="C02": pc*=.65     # coincides with SUV stock shortage
            pa*=.90
        for d in ds:
            s=round(sp/len(ds)*R.uniform(.85,1.15),2)
            spend.append(dict(date=d,campaign_id=cid,spend=s))
            sessions.append(dict(date=d,campaign_id=cid,sessions=max(1,round(s/R.uniform(2.2,3.4)))))
        for _ in range(nl):
            ln+=1; lid=f"L{ln:05d}"; d=R.choice(ds)
            q=R.random()<pq
            model="Ridge SUV" if cid=="C02" else R.choice(MODELS)
            status="qualified" if q else "unqualified"
            # CRM sync gap: some late-November statuses never recorded
            if m==11 and 16<=d.day<=20 and R.random()<.6: status=""
            attributed=cid if R.random()>.07 else ""
            leads.append(dict(lead_id=lid,created_date=d,campaign_id=attributed,model_interest=model,status=status))
            if q and R.random()<pa:
                an+=1; ad=min(d+dt.timedelta(R.randint(0,4)),ds[-1]); show=R.random()<ps
                appts.append(dict(appointment_id=f"A{an:05d}",lead_id=lid,scheduled_date=ad,showed=int(show)))
                if show and R.random()<pc:
                    sn+=1; sd=min(ad+dt.timedelta(R.randint(0,6)),ds[-1])
                    sales.append(dict(sale_id=f"S{sn:05d}",sale_date=sd,lead_id=lid if R.random()>.08 else "",
                        model=model,gross_profit=round(R.uniform(1400,4200))))
    for _ in range(R.randint(38,46)):  # walk-ins with no lead
        sn+=1; sales.append(dict(sale_id=f"S{sn:05d}",sale_date=R.choice(ds),lead_id="",model=R.choice(MODELS),gross_profit=round(R.uniform(1400,4200))))
    for model in MODELS:
        units=R.randint(55,75)
        if m==11 and model=="Ridge SUV": units=19
        inv.append(dict(month=f"2026-{m:02d}",model=model,units_available=units))
for n,r in [("campaigns",campaigns),("ad_spend",spend),("website_sessions",sessions),("leads",leads),("appointments",appts),("vehicle_sales",sales),("inventory",inv)]:
    write(n,r); print(n,len(r))
