import pandas as pd
import plotly.graph_objects as go
from plotly.subplots import make_subplots
import math
from datetime import datetime

# ─── CONFIG ───────────────────────────────────────────────────────────────────
file_path = "transactions_tagged.csv"
# All your categories
pos_cats    = ["income", "loan", "tata"]
exp_cats    = ["credit","food","groceries","rent","shopping",
               "subscriptions","transport","trip","tution"]
all_cats    = pos_cats + exp_cats
cols        = 3
inner_hole  = 0.5
outer_hole  = 0.8
# ────────────────────────────────────────────────────────────────────────────────

# 1) Load CSV and rename 'loan' column (which holds dates) → 'date'
df = pd.read_csv(file_path)
df.rename(columns={'loan': 'date'}, inplace=True)

# 2) Split month/day and assign year
df[['month','day']] = df['date'].str.split('/', expand=True).astype(int)
df['year'] = df['month'].apply(lambda m: 2024 if m >= 8 else 2025)

# 3) Build full datetime and yearMonth
df['dateFull'] = pd.to_datetime(dict(year=df['year'], month=df['month'], day=df['day']))
df['yearMonth'] = df['dateFull'].dt.to_period('M').dt.to_timestamp()

# 4) Ensure all categories present
grouped = (
    df.groupby(['yearMonth','category'])['amount']
      .sum()
      .unstack(fill_value=0)
      .reindex(columns=all_cats, fill_value=0)
      .sort_index()
)

months = list(grouped.index)
n      = len(months)
rows   = math.ceil((n+1)/cols)

# 5) Prepare subplot grid
titles = [m.strftime("%b %Y") for m in months] + ["Overall"]
specs  = [[{'type':'domain'}]*cols for _ in range(rows)]
fig    = make_subplots(
    rows=rows, cols=cols,
    specs=specs,
    subplot_titles=titles,
    horizontal_spacing=0.02,
    vertical_spacing=0.03
)

# 6) Monthly nested donuts
for i, month in enumerate(months):
    r = i//cols + 1
    c = i%cols  + 1

    pos_vals = grouped.loc[month, pos_cats].clip(lower=0)
    exp_vals = grouped.loc[month, exp_cats].abs()

    # inner ring: positives
    fig.add_trace(
        go.Pie(
            labels    = pos_cats,
            values    = pos_vals,
            hole      = inner_hole,
            hoverinfo = "label+percent+value",
            textinfo  = "none",
            sort      = False,
            showlegend=False
        ), row=r, col=c
    )

    # outer ring: expenses
    fig.add_trace(
        go.Pie(
            labels    = exp_cats,
            values    = exp_vals,
            hole      = outer_hole,
            hoverinfo = "label+percent+value",
            textinfo  = "none",
            sort      = False,
            showlegend=False
        ), row=r, col=c
    )

# 7) Overall nested donut (last cell)
ov_idx = len(months)
r = ov_idx//cols + 1
c = ov_idx%cols  + 1

ov_pos = grouped[pos_cats].sum()
ov_exp = grouped[exp_cats].sum().abs()

fig.add_trace(
    go.Pie(
        labels    = pos_cats + exp_cats,
        values    = list(ov_pos) + list(ov_exp),
        hole      = inner_hole,
        hoverinfo = "label+percent+value",
        textinfo  = "none",
        sort      = False,
        showlegend=True
    ), row=r, col=c
)

# 8) Final layout
fig.update_layout(
    title_text="Monthly & Overall Spending Breakdown",
    legend=dict(
        title="Category",
        orientation="v",
        x=1.02, y=1
    ),
    margin=dict(t=80, b=40, l=40, r=200),
    width=1100,
    height=300*rows
)

fig.show()

