from ortools.sat.python import cp_model
import json
import sys

raw = sys.stdin.read()

try:
    data = json.loads(raw)
except:
    print(json.dumps({"error": "Invalid JSON"}))
    sys.exit(0)

slots = data.get("slots", [])
tasks = data.get("tasks", [])
availability = data.get("availability", {})

model = cp_model.CpModel()

x = {}

# ---------------- VARIABLES
for t in range(len(tasks)):
    for s in range(len(slots)):
        x[t, s] = model.NewBoolVar(f"x_{t}_{s}")

# ---------------- 1 TASK = 1 SLOT
for t in range(len(tasks)):
    model.Add(sum(x[t, s] for s in range(len(slots))) == 1)

# ---------------- HELPERS
def day(s): return slots[s][0]
def hour(s): return slots[s][1]
def room(s): return slots[s][2]

def same_time(s1, s2):
    return day(s1) == day(s2) and hour(s1) == hour(s2)

# ---------------- SALLE CONFLICT
for s1 in range(len(slots)):
    for s2 in range(s1 + 1, len(slots)):
        if same_time(s1, s2) and room(s1) == room(s2):
            for t1 in range(len(tasks)):
                for t2 in range(t1 + 1, len(tasks)):
                    model.Add(x[t1, s1] + x[t2, s2] <= 1)

# ---------------- GROUPE CONFLICT
for s1 in range(len(slots)):
    for s2 in range(s1 + 1, len(slots)):
        if same_time(s1, s2):
            for t1 in range(len(tasks)):
                for t2 in range(t1 + 1, len(tasks)):
                    if tasks[t1]["groupe"] == tasks[t2]["groupe"]:
                        model.Add(x[t1, s1] + x[t2, s2] <= 1)

# ---------------- FORMATEUR CONFLICT
for s1 in range(len(slots)):
    for s2 in range(s1 + 1, len(slots)):
        if same_time(s1, s2):
            for t1 in range(len(tasks)):
                for t2 in range(t1 + 1, len(tasks)):
                    f1 = tasks[t1].get("formateur")
                    f2 = tasks[t2].get("formateur")
                    if f1 and f1 == f2:
                        model.Add(x[t1, s1] + x[t2, s2] <= 1)

# ---------------- DISPONIBILITE FORMATEUR
for t in range(len(tasks)):
    f = tasks[t].get("formateur")
    if not f:
        continue

    allowed = set(availability.get(f, []))

    for s in range(len(slots)):
        if (day(s), hour(s)) not in allowed:
            model.Add(x[t, s] == 0)

# ---------------- OBJECTIF (réduction trous)
penalties = []

for t in range(len(tasks)):
    for s in range(len(slots) - 1):
        gap = model.NewBoolVar(f"gap_{t}_{s}")
        model.Add(gap >= x[t, s] - x[t, s + 1])
        penalties.append(gap)

model.Minimize(sum(penalties))

# ---------------- SOLVER
solver = cp_model.CpSolver()
solver.parameters.max_time_in_seconds = 10

status = solver.Solve(model)

if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    print(json.dumps({"error": "No solution"}))
    sys.exit(0)

solution = []

for t in range(len(tasks)):
    for s in range(len(slots)):
        if solver.Value(x[t, s]) == 1:
            solution.append({
                "taskId": tasks[t]["id"],
                "slot": slots[s],
                "groupe": tasks[t]["groupe"],
                "formateur": tasks[t].get("formateur")
            })

print(json.dumps(solution))