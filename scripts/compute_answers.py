"""Reference calculations, written independently of the app. Writes eval/answer_key.json."""
import csv, json, math, pathlib
from collections import defaultdict
ROOT = pathlib.Path(__file__).resolve().parent.parent
def rd(n): return list(csv.DictReader(open(ROOT/"data"/f"{n}.csv")))
camps={c["campaign_id"]:c for c in rd("campaigns")}
leads=rd("leads"); L={l["lead_id"]:l for l in leads}
spend=rd("ad_spend"); appts=rd("appointments"); sales=rd("vehicle_sales"); inv=rd("inventory")
def metrics(month, cids=None):
    cids=set(cids or camps)
    ok=lambda lid: lid in L and L[lid]["campaign_id"] in cids
    sp=sum(float(r["spend"]) for r in spend if r["date"][:7]==month and r["campaign_id"] in cids)
    ml=[l for l in leads if l["created_date"][:7]==month and l["campaign_id"] in cids]
    q=sum(l["status"]=="qualified" for l in ml)
    a=[x for x in appts if x["scheduled_date"][:7]==month and ok(x["lead_id"])]
    sh=sum(x["showed"]=="1" for x in a)
    s=sum(1 for x in sales if x["sale_date"][:7]==month and ok(x["lead_id"]))
    d=lambda n,k: round(n/k,4) if k else None
    return dict(spend=round(sp,2),leads=len(ml),qualified=q,unknown_status=sum(l["status"]=="" for l in ml),
      appointments=len(a),shown=sh,sales=s,cost_per_lead=d(sp,len(ml)),cost_per_qualified_lead=d(sp,q),
      cost_per_sale=d(sp,s),qualification_rate=d(q,len(ml)),appointment_rate=d(len(a),q),show_rate=d(sh,len(a)),close_rate=d(s,sh))
M=["2026-10","2026-11"]
total={m:metrics(m) for m in M}
by_c={m:{c:metrics(m,[c]) for c in camps} for m in M}
channels=sorted({c["channel"] for c in camps.values()})
by_ch={m:{ch:metrics(m,[k for k,v in camps.items() if v["channel"]==ch]) for ch in channels} for m in M}
def factors(t): return dict(cost_per_lead=t["spend"]/t["leads"],leads_per_qualified=t["leads"]/t["qualified"],
  qualified_per_appointment=t["qualified"]/t["appointments"],appointments_per_show=t["appointments"]/t["shown"],shows_per_sale=t["shown"]/t["sales"])
f0,f1=factors(total[M[0]]),factors(total[M[1]])
tot=math.log(total[M[1]]["cost_per_sale"]/total[M[0]]["cost_per_sale"])
decomp={k:round(math.log(f1[k]/f0[k])/tot,3) for k in f0}
allsales={m:sum(x["sale_date"][:7]==m for x in sales) for m in M}
unmatched={m:sum(x["sale_date"][:7]==m and not(x["lead_id"] and L[x["lead_id"]]["campaign_id"]) for x in sales) for m in M}
nov=by_c["2026-11"]; name=lambda c:camps[c]["campaign_name"]
key=dict(total=total,by_campaign=by_c,by_channel=by_ch,decomposition_share_of_log_change=decomp,
 all_sales=allsales,unattributed_sales=unmatched,
 unattributed_leads={m:sum(l["created_date"][:7]==m and not l["campaign_id"] for l in leads) for m in M},
 top_channel_by_sales=max(channels,key=lambda c:by_ch["2026-11"][c]["sales"]),
 highest_cpql_campaign=name(max(nov,key=lambda c:nov[c]["cost_per_qualified_lead"] or 0)),
 lowest_cps_campaign=name(min(nov,key=lambda c:nov[c]["cost_per_sale"] or 9e9)),
 inventory={f'{r["month"]} {r["model"]}':int(r["units_available"]) for r in inv if r["month"] in M})
json.dump(key,open(ROOT/"eval"/"answer_key.json","w"),indent=1)
for m in M: print(m,total[m])
print(decomp, allsales, unmatched, key["top_channel_by_sales"], key["highest_cpql_campaign"], key["lowest_cps_campaign"])
for ch in channels: print(ch,[ (by_ch[m][ch]["spend"],by_ch[m][ch]["leads"],by_ch[m][ch]["qualified"],by_ch[m][ch]["sales"]) for m in M])
for c in camps: print(name(c),[(by_c[m][c]["qualified"],by_c[m][c]["sales"],by_c[m][c]["cost_per_qualified_lead"]) for m in M])
