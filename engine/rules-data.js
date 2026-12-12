// Generated from rules.json by tools/sync-rules.mjs. Do not edit by hand.
export default [
 {
  "id": "Z1",
  "area": "zones",
  "rule": "Zones are anchored on two tested markers: AeT = top of Z2, LT = top of Z3. Five zones plus a recovery zone.",
  "source": "UA",
  "quote": "anchored by the two primary aerobic metabolic markers: AeT (top of Z2) and the LT (top of Z3).",
  "where": "UA book, Ch.3, Intensity Zone Systems"
 },
 {
  "id": "Z2",
  "area": "zones",
  "rule": "Top of Z1 is about 10% below AeT HR.",
  "source": "UA",
  "quote": "Heart rate at the top of Zone 1 will be about 10 percent below your AeT (top of Zone 2).",
  "where": "UA book, Ch.3, Zone 1"
 },
 {
  "id": "Z3",
  "area": "zones",
  "rule": "Recovery-zone HR is at least 20% below the top of Z1.",
  "source": "UA",
  "quote": "Heart rate for recovery workouts should be at least 20 percent below the upper Zone 1 heart rate.",
  "where": "UA book, Ch.3, Recovery Zone"
 },
 {
  "id": "Z4",
  "area": "zones",
  "rule": "Z4 (aerobic power) work is done near 95% of max HR (90-95%).",
  "source": "UA",
  "quote": "Intensity needs to be 90–95 percent of maximum heart rate.",
  "where": "UA book, Ch.9, Workout categories"
 },
 {
  "id": "Z5",
  "area": "zones",
  "rule": "Z5 lasts under 30-45 s; HR is not a valid guide there.",
  "source": "UA",
  "quote": "Due to the lag in cardiac response, heart rate is not a good measure of this workload.",
  "where": "UA book, Ch.3, Zone 5"
 },
 {
  "id": "T1",
  "area": "testing",
  "rule": "LT test: maximal sustained uphill effort of 30-60 min (30 min if less trained); average HR = LT.",
  "source": "UA",
  "quote": "At the end, your average heart rate will indicate your LT intensity (top of Zone 3).",
  "where": "UA book, Ch.5, Lactate Threshold Testing"
 },
 {
  "id": "T2",
  "area": "testing",
  "rule": "Less-trained athletes use the 30-minute LT test.",
  "source": "UA",
  "quote": "The less well trained should use thirty minutes of sustained effort",
  "where": "UA book, Ch.5, Lactate Threshold Testing"
 },
 {
  "id": "T3",
  "area": "testing",
  "rule": "AeT fallback without lab/lactate: MAF = 180 - age (+/-5 modifiers); conservative.",
  "source": "UA",
  "quote": "subtracting your age from 180",
  "where": "UA book, Ch.5, Aerobic Threshold Testing"
 },
 {
  "id": "T4",
  "area": "testing",
  "rule": "AeT via HR drift: steady ~1 h; drift under 5% = at/below AeT.",
  "source": "UAW",
  "quote": "If the heart rate drift is less than 5 percent, your starting heart rate was below AeT.",
  "where": "uphillathlete.com Aerobic Self-Assessment page (web, fetched 2026-12-10)"
 },
 {
  "id": "T5",
  "area": "testing",
  "rule": "Ten Percent Test: LT HR / AeT HR; more than 10% = Aerobic Deficiency (ADS).",
  "source": "UA",
  "quote": "With more than a 10 percent spread between thresholds, an athlete still has aerobic deficiency and needs to build more aerobic base.",
  "where": "UA book, Ch.3, The Ten Percent Test"
 },
 {
  "id": "T6",
  "area": "testing",
  "rule": "The percentage is computed by dividing the higher HR by the lower HR.",
  "source": "UA",
  "quote": "dividing the higher heart rate by the lower heart rate",
  "where": "UA book, Ch.3, The Ten Percent Test"
 },
 {
  "id": "T7",
  "area": "testing",
  "rule": "Re-check aerobic development (same course, same HR) about every two weeks.",
  "source": "UA",
  "quote": "You can recheck your aerobic development every two weeks or so",
  "where": "UA book, Ch.5, Getting Started"
 },
 {
  "id": "E1",
  "area": "endurance",
  "rule": "Z1+Z2 make up about 80-90% of annual volume.",
  "source": "UA",
  "quote": "make up about 80 to 90 percent of your total annual training volume",
  "where": "UA book, Ch.5, Continuous Training"
 },
 {
  "id": "E2",
  "area": "endurance",
  "rule": "Z1 alone is 50-70% of annual aerobic volume.",
  "source": "UA",
  "quote": "It should account for between 50 and 70 percent of the annual aerobic training volume for all mountain athletes.",
  "where": "UA book, Ch.3, Zone 1"
 },
 {
  "id": "E3",
  "area": "endurance",
  "rule": "Z3 is at most 10% of annual volume.",
  "source": "UA",
  "quote": "This intensity should typically make up no more than 10 percent of the total annual training volume.",
  "where": "UA book, Ch.3, Zone 3"
 },
 {
  "id": "E4",
  "area": "endurance",
  "rule": "With ADS, almost all base work can be Z2.",
  "source": "UA",
  "quote": "can do almost all their aerobic base training in Zone 2",
  "where": "UA book, Ch.3, Zone 2"
 },
 {
  "id": "E5",
  "area": "endurance",
  "rule": "Without ADS, Z2 is at most 15% of weekly volume; base work goes in Z1.",
  "source": "UA",
  "quote": "Otherwise, you will use Zone 2 sparingly for no more than 15 percent of total weekly volume and do the base work in Zone 1.",
  "where": "UA book, Ch.11, B week"
 },
 {
  "id": "E6",
  "area": "endurance",
  "rule": "Intensity gate: spread over 10% means delay Z3 and at most one higher-intensity session a week; 10% or less allows up to two.",
  "source": "UA",
  "quote": "If your AeT-to-LT spread is greater than 10 percent, delay the introduction of Zone 3 workouts and limit the higher-intensity workouts to no more than once a week.",
  "where": "UA book, Ch.11, Cornerstone of the Base"
 },
 {
  "id": "E7",
  "area": "endurance",
  "rule": "Override: add one Z3 workout a week once within two months of the first race, even with ADS.",
  "source": "UA",
  "quote": "Begin to add one Zone 3 workout each week when within two months of your first race.",
  "where": "UA book, Ch.11, High Intensity"
 },
 {
  "id": "E8",
  "area": "endurance",
  "rule": "Adding intensity may not cut Z1-2 volume by more than 5%.",
  "source": "UA",
  "quote": "Adding intensity should not require reducing the volume of training more than 5 percent.",
  "where": "UA book, Ch.11, High Intensity"
 },
 {
  "id": "E9",
  "area": "endurance",
  "rule": "Z3 starts at about 5% of weekly volume and grows by at most 10% per week.",
  "source": "UA",
  "quote": "Start with about 5 percent of weekly volume in Zone 3. Add Zone 3 volume gradually and not more than 10 percent per week.",
  "where": "UA book, Ch.11, Guidelines for intensity"
 },
 {
  "id": "E10",
  "area": "endurance",
  "rule": "First Z3 sessions (Category 1): 20-30 min total, e.g. 3x7-8 min at 3:1-4:1 work:rest.",
  "source": "UA",
  "quote": "twenty to thirty minutes of Zone 3 done as an interval workout",
  "where": "UA book, Ch.11, Guidelines for intensity"
 },
 {
  "id": "E11",
  "area": "endurance",
  "rule": "Z4 is added only once Z3 is about 10% of weekly volume, starting at no more than 5% of weekly volume, by replacing Z3.",
  "source": "UA",
  "quote": "Start with no more than 5 percent of your total weekly volume in Zone 4.",
  "where": "UA book, Ch.11, Guidelines for intensity"
 },
 {
  "id": "E12",
  "area": "endurance",
  "rule": "When Z3/Z4 are added, drop or reduce Z2; base work moves to Z1.",
  "source": "UA",
  "quote": "Drop or reduce Zone 2 training when you begin adding Zone 3 or 4 work to your plan.",
  "where": "UA book, Ch.11, Guidelines for intensity"
 },
 {
  "id": "E13",
  "area": "endurance",
  "rule": "Z4 sessions: 15-30 min total work, bouts 30 s to 8 min.",
  "source": "UA",
  "quote": "Total volume of the work bouts can range from fifteen to thirty minutes.",
  "where": "UA book, Ch.5, Aerobic Power Intervals"
 },
 {
  "id": "E14",
  "area": "endurance",
  "rule": "30/30s: start 2x6 min, then 2x8, 2x10 up to 2x15, then one 20-min set.",
  "source": "UA",
  "quote": "We like to start athletes with 2×6 min of 30/30s",
  "where": "UA book, Ch.5, 30/30s"
 },
 {
  "id": "E15",
  "area": "endurance",
  "rule": "Z3 and Z4 sessions on separate days, at least 72 h apart.",
  "source": "UA",
  "quote": "do the Zone 3 and Zone 4 workouts on separate days and allow at least seventy-two hours between them.",
  "where": "UA book, Ch.5, 30/30s"
 },
 {
  "id": "E16",
  "area": "endurance",
  "rule": "Tempo (continuous Z3): 20-60 min with 10-20 min Z1 before and after.",
  "source": "UA",
  "quote": "They are usually from twenty to sixty minutes in length.",
  "where": "UA book, Ch.5, Tempo"
 },
 {
  "id": "E17",
  "area": "endurance",
  "rule": "Pick-ups: 6-8 x 8-15 s, never a full sprint, 2 min easy between, one workout a week.",
  "source": "UA",
  "quote": "a single workout per week of these is plenty",
  "where": "UA book, Ch.5, Pick-ups"
 },
 {
  "id": "E18",
  "area": "endurance",
  "rule": "Hill sprints/bounding: 6-8 x 10 s max effort on ~30% grade, 2 min walk-down, once a week in base; add at most 2 reps/week; never longer than 10 s.",
  "source": "UA",
  "quote": "Add no more than two repetitions per week to the total volume.",
  "where": "UA book, Ch.5, Hill Sprint/Bounding Workout"
 },
 {
  "id": "E19",
  "area": "endurance",
  "rule": "Hill sprints start in base only if general strength is adequate.",
  "source": "UA",
  "quote": "Start this in the Base Period one time per week if your general strength is adequate.",
  "where": "UA book, Ch.9, Anaerobic Capacity"
 },
 {
  "id": "E20",
  "area": "endurance",
  "rule": "Aerobic base sessions stay aerobic; no drifting harder.",
  "source": "HA",
  "quote": "aerobic base building needs to stay aerobic",
  "where": "The Hybrid Athlete p.65"
 },
 {
  "id": "E21",
  "area": "endurance",
  "rule": "Alactic/sprint work matters less for a hybrid athlete than a specialist.",
  "source": "HA",
  "quote": "alactic/power training is far less necessary for a hybrid athlete than a specialist",
  "where": "The Hybrid Athlete p.65"
 },
 {
  "id": "E22",
  "area": "endurance",
  "rule": "Intervals and tempo must progress (shorter rest, longer or faster) or they are pointless.",
  "source": "HA",
  "quote": "If the rest periods aren’t getting shorter or the intervals aren’t getting longer or faster, then they are serving no purpose.",
  "where": "The Hybrid Athlete p.68"
 },
 {
  "id": "E23",
  "area": "endurance",
  "rule": "Volume check: if you couldn't repeat today's Z1-2 workout day after day, it was too much.",
  "source": "UA",
  "quote": "If you can’t do the same workout you did yesterday again today, and tomorrow and the day after for days on end, then you are doing too much.",
  "where": "UA book, Ch.5, Putting Some Numbers to It"
 },
 {
  "id": "E24",
  "area": "endurance",
  "rule": "Main training is weight-bearing (foot-borne); bike/swim are for recovery.",
  "source": "UA",
  "quote": "you should give priority to weight-bearing exercise.",
  "where": "UA book, Ch.3, Specificity and Cross-Training"
 },
 {
  "id": "E25",
  "area": "endurance",
  "rule": "Cross-training modes help only if you handle under ~6 h/week of running.",
  "source": "UA",
  "quote": "If you can only handle running less than twenty-five miles (forty kilometers) or six hours per week, then you will see benefits from adding other modes",
  "where": "UA book, Ch.3, Specificity and Cross-Training"
 },
 {
  "id": "E26",
  "area": "endurance",
  "rule": "Flat sprinting isn't general conditioning; if sprints are done, do them uphill.",
  "source": "HA",
  "quote": "if it must be done, it should be done uphill",
  "where": "The Hybrid Athlete p.118"
 },
 {
  "id": "E27",
  "area": "endurance",
  "rule": "If running hurts, skip 3-4 days of running instead of running shorter.",
  "source": "HA",
  "quote": "It is far better to skip 3-4 days of running entirely than run shorter distances for a few weeks",
  "where": "The Hybrid Athlete p.114"
 },
 {
  "id": "P1",
  "area": "progression",
  "rule": "Weekly distance/vertical/time rise at most 10% (more allowed right after a recovery week).",
  "source": "UA",
  "quote": "keep distance, vertical, and time increases at 10 percent or less from week to week except after a recovery week",
  "where": "UA book, Ch.11, Base Period Guidelines"
 },
 {
  "id": "P2",
  "area": "progression",
  "rule": "No more than three consecutive weeks of increases.",
  "source": "UA",
  "quote": "Do not increase distance and vertical for more than three weeks in a row.",
  "where": "UA book, Ch.11, Base Period Guidelines"
 },
 {
  "id": "P3",
  "area": "progression",
  "rule": "Increase only one of distance, vertical, intensity per week; if two, keep combined under 15%.",
  "source": "UA",
  "quote": "Do not increase distance, vertical, and intensity in a single week.",
  "where": "UA book, Ch.11, Base Period Guidelines"
 },
 {
  "id": "P4",
  "area": "progression",
  "rule": "Combined increases stay under 15%.",
  "source": "UA",
  "quote": "keep the increases to under 15 percent",
  "where": "UA book, Ch.11, Base Period Guidelines"
 },
 {
  "id": "P5",
  "area": "progression",
  "rule": "Typical cycle is 3 build weeks + 1 recovery week; 2:1 is allowed.",
  "source": "UA",
  "quote": "we mostly used three weeks of gradually building the workload followed by a recovery week",
  "where": "UA book, Ch.11, Modulation of the Training Load"
 },
 {
  "id": "P6",
  "area": "progression",
  "rule": "Recovery week: volume cut to about 50% (40-60%), at most one intensity session.",
  "source": "UA",
  "quote": "Cut to 50 percent of the total volume.",
  "where": "UA book, Ch.11, R week"
 },
 {
  "id": "P7",
  "area": "progression",
  "rule": "Recovery week: no more than one intensity session.",
  "source": "UA",
  "quote": "Don’t do more than one intensity session.",
  "where": "UA book, Ch.11, Modulation guidelines"
 },
 {
  "id": "P8",
  "area": "progression",
  "rule": "Recovery week: long workout ~40% of week, late in the week; high intensity halved, one session late; ME dropped or halved; one core session; hill sprints halved.",
  "source": "UA",
  "quote": "Aim for a long workout of around 40 percent of your overall weekly distance/vertical.",
  "where": "UA book, Ch.11, R week"
 },
 {
  "id": "P9",
  "area": "progression",
  "rule": "Base/Intensity weeks: long workout 30-40% of weekly volume; rest over at least four workouts.",
  "source": "UA",
  "quote": "Aim for between 30–40 percent of your overall weekly distance/vertical on this one run/ski.",
  "where": "UA book, Ch.11, B week"
 },
 {
  "id": "P10",
  "area": "progression",
  "rule": "Base weeks: two strength workouts (general or specific).",
  "source": "UA",
  "quote": "Strength: Two workouts per week. These can be General or Specific",
  "where": "UA book, Ch.11, B week"
 },
 {
  "id": "P11",
  "area": "progression",
  "rule": "Starting volume after a break of more than 4 weeks: ~50% of the previous cycle's average weekly hours.",
  "source": "UA",
  "quote": "start week one with about 50 percent of the previous training cycle’s average weekly hours",
  "where": "UA book, Ch.10, Where to Start"
 },
 {
  "id": "P12",
  "area": "progression",
  "rule": "Missed training over ~5% of a month's load means stepping back in the plan.",
  "source": "UA",
  "quote": "do not diminish the training load by more than roughly 5 percent in a month",
  "where": "UA book, Ch.3, Continuity"
 },
 {
  "id": "P13",
  "area": "progression",
  "rule": "Annual hours: under 350-400 h/yr may rise up to 25%/yr; over 500 h/yr at most 10%.",
  "source": "UA",
  "quote": "For them, a 10 percent jump in yearly volume should be considered a maximum.",
  "where": "UA book, Ch.3, Gradualness"
 },
 {
  "id": "P14",
  "area": "progression",
  "rule": "Hard intensity and strength sessions need 2-3 days before a similar load.",
  "source": "UA",
  "quote": "High-intensity exercise and strength training require the longest recovery times of two to three full days",
  "where": "UA book, Ch.3, Recovery Times"
 },
 {
  "id": "P15",
  "area": "progression",
  "rule": "HA has no fixed weekly ramp percentage; increase very slowly.",
  "source": "HA",
  "quote": "There is no fixed percentage here per week",
  "where": "The Hybrid Athlete p.113"
 },
 {
  "id": "M1",
  "area": "ME",
  "rule": "Gym ME: box step-up, front lunge, split jump squat, squat jump, 6x10 each, 1 min rest; workouts 1-2 bodyweight, 3-4 +10% BW ... workout 12 at +20% BW.",
  "source": "UA",
  "quote": "Third and fourth workout add 10 percent of body weight.",
  "where": "UA book, Ch.8, Gym-based ME workout"
 },
 {
  "id": "M2",
  "area": "ME",
  "rule": "If more than 12 days pass between ME sessions, repeat the previous one.",
  "source": "UA",
  "quote": "if you go more than twelve days, repeat the previous workout rather than moving ahead to the next one.",
  "where": "UA book, Ch.8, Gym-based ME workout"
 },
 {
  "id": "M3",
  "area": "ME",
  "rule": "Outdoor ME: 20-50% grade; start with 2x8-10 min uphill at low-level leg burn, build to 40 min; pack weight starts at 10-15% BW.",
  "source": "UA",
  "quote": "Start by carrying no more than 10–15 percent of your body weight.",
  "where": "UA book, Ch.8, Outdoor ME workout"
 },
 {
  "id": "M4",
  "area": "ME",
  "rule": "ME frequency: one session per 7-10 days in base (beginners one a week; experienced up to two).",
  "source": "UA",
  "quote": "One session of this workout each week to ten days is adequate during the Base Period",
  "where": "UA book, Ch.8, Outdoor ME workout"
 },
 {
  "id": "M5",
  "area": "ME",
  "rule": "ME is kept 72 h apart from Z3/Z4 sessions, with high Z1 volume around it.",
  "source": "UA",
  "quote": "be sure to keep these separated by 72 hours and maintain a high volume of Zone 1 aerobic base training during this time.",
  "where": "UA book, Ch.8, Frontier Fiber Model"
 },
 {
  "id": "M6",
  "area": "ME",
  "rule": "High Z1 volume must be maintained during ME blocks.",
  "source": "UA",
  "quote": "it is critical that you do a high volume of basic aerobic training in Zone 1 for maintenance.",
  "where": "UA book, Ch.8, Muscular Endurance"
 },
 {
  "id": "M7",
  "area": "ME",
  "rule": "Skimo racers/runners drop leg ME when Z3/Z4 begins; ski mountaineers keep ME (2x/week) instead of Z3/Z4.",
  "source": "UA",
  "quote": "Drop muscular endurance and begin integrating Zone 3 or Zone 4 workouts. Ski mountaineering, move to two times/week.",
  "where": "UA book, Ch.11, I week"
 },
 {
  "id": "M8",
  "area": "ME",
  "rule": "Ski mountaineering swaps Z3/Z4 intervals for extra ME.",
  "source": "UA",
  "quote": "Ski mountaineer training hence needs added ME work in place of Zone 3 and Zone 4 interval training.",
  "where": "UA book, Ch.12, intro"
 },
 {
  "id": "M9",
  "area": "ME",
  "rule": "Upper-body ME for skimo (single-poling, ski-erg) can run twice a week in early base as a second session on leg days.",
  "source": "UA",
  "quote": "These types of workouts can be included twice per week in the early Base Period as a second workout on days with leg-focused workouts.",
  "where": "UA book, Ch.8, Upper-Body Training for Skimo"
 },
 {
  "id": "S1",
  "area": "strength",
  "rule": "General strength sufficiency marker: a half squat with bodyweight on the shoulders.",
  "source": "UA",
  "quote": "can’t do a half squat with your own body weight carried on your shoulders",
  "where": "UA book, Ch.6, General Strength"
 },
 {
  "id": "S2",
  "area": "strength",
  "rule": "Squatting twice bodyweight is unlikely to help mountain endurance performance.",
  "source": "UA",
  "quote": "it is doubtful that being able to squat twice your body weight will add anything to your performance",
  "where": "UA book, Ch.6, General Strength"
 },
 {
  "id": "S3",
  "area": "strength",
  "rule": "Endurance athletes should gain strength without adding body mass.",
  "source": "UA",
  "quote": "Gaining strength without adding to overall body mass is critically important for endurance sports.",
  "where": "UA book, Ch.6, Summary"
 },
 {
  "id": "S4",
  "area": "strength",
  "rule": "Max strength sits in early base, twice a week; core/general strength twice a week in transition.",
  "source": "UA",
  "quote": "Use the max strength in the early Base Period twice per week.",
  "where": "UA book, Ch.9, General and Max Strength"
 },
 {
  "id": "S5",
  "area": "strength",
  "rule": "For endurance athletes, lifting is low-rep, high-intensity, power-focused; never high-rep sport imitation.",
  "source": "HA",
  "quote": "which means relatively low repetitions and high intensity",
  "where": "The Hybrid Athlete p.135"
 },
 {
  "id": "S6",
  "area": "strength",
  "rule": "Estimate an endurance athlete's 1RM from heavy training singles/doubles, not calculators.",
  "source": "HA",
  "quote": "1RM is best calculated by performing heavy “training” maxes",
  "where": "The Hybrid Athlete p.136"
 },
 {
  "id": "S7",
  "area": "strength",
  "rule": "About 1-1.5 h/week of lifting is enough for an endurance athlete.",
  "source": "HA",
  "quote": "You can spend 1-1.5 hours a week in the weight room now",
  "where": "The Hybrid Athlete p.141"
 },
 {
  "id": "S8",
  "area": "strength",
  "rule": "Endurance athletes still need some hypertrophy work or muscle cross-section falls.",
  "source": "HA",
  "quote": "Muscular cross section will decrease if the budding endurance athlete does not devote a portion of his or her training to hypertrophy.",
  "where": "The Hybrid Athlete p.60"
 },
 {
  "id": "R1",
  "area": "max strength",
  "rule": "Strength loading: 80-92.5% 1RM, sets of 3-6.",
  "source": "SMS",
  "quote": "Anything in the 80-92.5% range of your 1RM will cause great strength gains",
  "where": "Strength Made Simple p.13"
 },
 {
  "id": "R2",
  "area": "max strength",
  "rule": "Too light if easy sets of 7+; too heavy if you can't do a few sets of 3.",
  "source": "SMS",
  "quote": "If you can do easy sets of 7+ reps, it’s too light.",
  "where": "Strength Made Simple p.13"
 },
 {
  "id": "R3",
  "area": "max strength",
  "rule": "2-5 sets per movement type per session; sets count across all exercises of a pattern.",
  "source": "SMS",
  "quote": "For most lifters, between 2 and 5 sets per movement type per session seems to work best.",
  "where": "Strength Made Simple p.21"
 },
 {
  "id": "R4",
  "area": "max strength",
  "rule": "Under 15 heavy sets per session.",
  "source": "SMS",
  "quote": "much more than 15 heavy work sets in a total session drops most below the minimum loading thresholds",
  "where": "Strength Made Simple p.21"
 },
 {
  "id": "R5",
  "area": "max strength",
  "rule": "Minimum standard for basic strength: sets of 3-6 at 82.5%+ 1RM; below it is junk volume (end session).",
  "source": "SMS",
  "quote": "you know you are underperforming when you can’t do sets of 3 to 6 with at least 82.5% of your 1RM",
  "where": "Strength Made Simple p.19"
 },
 {
  "id": "R6",
  "area": "max strength",
  "rule": "Start an accumulation at about RPE 7.",
  "source": "SMS",
  "quote": "at your best estimate of RPE 7",
  "where": "Strength Made Simple p.24"
 },
 {
  "id": "R7",
  "area": "max strength",
  "rule": "Each week beat last week; RPE rises by at most 1 point.",
  "source": "SMS",
  "quote": "never add so much weight that you have to increase more than one point on the RPE scale from the week prior",
  "where": "Strength Made Simple p.44"
 },
 {
  "id": "R8",
  "area": "max strength",
  "rule": "Train each movement 2-4x/week.",
  "source": "SMS",
  "quote": "a per-movement frequency of 2-4x per muscle per week is great",
  "where": "Strength Made Simple p.26"
 },
 {
  "id": "R9",
  "area": "max strength",
  "rule": "Plan sets so you reach MRV at the end of accumulation.",
  "source": "SMS",
  "quote": "you’ll reach your maximum ability to recover",
  "where": "Strength Made Simple p.29"
 },
 {
  "id": "R10",
  "area": "max strength",
  "rule": "If you could still PR at deload time, add a set next mesocycle.",
  "source": "SMS",
  "quote": "deload anyway but raise the average volume (number of sets for that movement type) in your next mesocycle by a set",
  "where": "Strength Made Simple p.30"
 },
 {
  "id": "R11",
  "area": "max strength",
  "rule": "One stalled movement: recovery session at half the planned weight, same sets/reps, then resume.",
  "source": "SMS",
  "quote": "do all the planned sets at the planned reps but at half of the planned weight",
  "where": "Strength Made Simple p.31"
 },
 {
  "id": "R12",
  "area": "max strength",
  "rule": "Deload week: first half same sets/reps at 70% load; second half at 50%.",
  "source": "SMS",
  "quote": "as the week before but at only 70% of last week’s weight",
  "where": "Strength Made Simple p.32"
 },
 {
  "id": "R13",
  "area": "max strength",
  "rule": "Deloads typically come after 3-6 weeks.",
  "source": "SMS",
  "quote": "after about 3-6 weeks of training in most cases",
  "where": "Strength Made Simple p.32"
 },
 {
  "id": "R14",
  "area": "max strength",
  "rule": "Never skip or shorten a deload.",
  "source": "SMS",
  "quote": "Don’t skip the deload or cut it short!",
  "where": "Strength Made Simple p.45"
 },
 {
  "id": "R15",
  "area": "max strength",
  "rule": "Phase potentiation: hypertrophy block, then strength block, then (optional) peaking.",
  "source": "SMS",
  "quote": "a hypertrophy block, then a strength block, then a peaking block",
  "where": "Strength Made Simple p.34"
 },
 {
  "id": "R16",
  "area": "max strength",
  "rule": "Peaking is optional.",
  "source": "SMS",
  "quote": "you don’t have to peak if you don’t want to",
  "where": "Strength Made Simple p.36"
 },
 {
  "id": "R17",
  "area": "max strength",
  "rule": "Peaking: RPE 7-9, final week RPE 3-6.",
  "source": "SMS",
  "quote": "When peaking, intensities should range from RPE 7 to RPE 9.",
  "where": "Strength Made Simple p.34"
 },
 {
  "id": "R18",
  "area": "max strength",
  "rule": "Beginners (0-3 yr): avoid RPE 10 and near-MRV volume.",
  "source": "SMS",
  "quote": "Avoid near-MRV volumes.",
  "where": "Strength Made Simple p.38"
 },
 {
  "id": "R19",
  "area": "max strength",
  "rule": "Prioritised lift: one extra weekly session; others drop to maintenance.",
  "source": "SMS",
  "quote": "usually with one extra session per week more than usual",
  "where": "Strength Made Simple p.41"
 },
 {
  "id": "R20",
  "area": "max strength",
  "rule": "Not all lifts can be maximised at once.",
  "source": "SMS",
  "quote": "there’s no way to magically maximize all of your lifts at the same time",
  "where": "Strength Made Simple p.41"
 },
 {
  "id": "R21",
  "area": "max strength",
  "rule": "Still sore by the next session = too much volume.",
  "source": "SMS",
  "quote": "If you’re training so much that you’re still sore by the next session, you’re training too much.",
  "where": "Strength Made Simple p.20"
 },
 {
  "id": "R22",
  "area": "max strength",
  "rule": "Warm-up ends with a potentiation set: working weight or 90% for 1-2 reps.",
  "source": "SMS",
  "quote": "Do the working weight itself or 90% of it for 1-2 reps.",
  "where": "Strength Made Simple p.10"
 },
 {
  "id": "R23",
  "area": "max strength",
  "rule": "HA: no true 1RM tests in training; ~95% daily-max singles.",
  "source": "HA",
  "quote": "the author does not recommend true 1 rep maxes in training",
  "where": "The Hybrid Athlete p.55"
 },
 {
  "id": "R24",
  "area": "max strength",
  "rule": "HA: heavy work rotates singles, triples and fives.",
  "source": "HA",
  "quote": "between heavy (but not maximal) singles, triples, and sets of five",
  "where": "The Hybrid Athlete p.55"
 },
 {
  "id": "H1",
  "area": "hypertrophy",
  "rule": "Each mesocycle starts at MEV.",
  "source": "RPW",
  "quote": "MEV serves as your starting point for each mesocycle.",
  "where": "rpstrength.com Training Volume Landmarks (web, fetched 2026-12-10)"
 },
 {
  "id": "H2",
  "area": "hypertrophy",
  "rule": "Weekly sets adjust by feedback: both scores 1 -> +2-3 sets; 3s plus soreness 3-4 -> hold; performance 4 -> recovery/deload.",
  "source": "RPW",
  "quote": "1s on both metrics: Add 2-3 sets next week",
  "where": "rpstrength.com Training Volume Landmarks (web, fetched 2026-12-10)"
 },
 {
  "id": "H3",
  "area": "hypertrophy",
  "rule": "Deload drops volume to MV.",
  "source": "RPW",
  "quote": "Program a deload week: Drop to MV levels",
  "where": "rpstrength.com Training Volume Landmarks (web, fetched 2026-12-10)"
 },
 {
  "id": "H4",
  "area": "hypertrophy",
  "rule": "Working sets: 30-85% 1RM, 5-30 reps, 0-4 RIR.",
  "source": "RPW",
  "quote": "Rep range: 5-30 reps per set",
  "where": "rpstrength.com Training Volume Landmarks (web, fetched 2026-12-10)"
 },
 {
  "id": "H5",
  "area": "hypertrophy",
  "rule": "MV is about 6 sets/muscle/week at 2x/week frequency (general figure).",
  "source": "RPW",
  "quote": "typically around 6 working sets per muscle group per week when training each muscle at least twice weekly.",
  "where": "rpstrength.com Training Volume Landmarks (web, fetched 2026-12-10)"
 },
 {
  "id": "H6",
  "area": "hypertrophy",
  "rule": "Per-muscle landmarks (MV/MEV/MAV/MRV sets/week): quads 2-4/4-6/6-14/14-18; hamstrings 0-2/2-4/2-8/8-14; glutes 2-6/6-8/8-24/24-30; chest 2-4/4-6/6-16/16-24; side delts 2-6/6-8/8-24/24-30; rear delts 0-4/0-4/4-12/12-20; biceps 6-8/8-10/14-20/20-26; triceps 0-4/4-6/6-16/16-20; calves 2-4/4-6/6-16/16-24. Back: not readable (image).",
  "source": "RPW",
  "quote": "| 2 - 4 | 4 - 6 | 6 - 14 | 14 - 18 |",
  "where": "rpstrength.com per-muscle guides (quads row quoted; each page's table row fetched) (web, fetched 2026-12-10)"
 },
 {
  "id": "H7",
  "area": "hypertrophy",
  "rule": "HA: 8-12 reps near failure; returns diminish after 2-3 sets to fatigue.",
  "source": "HA",
  "quote": "once fatigue is reached in two to three consecutive sets, generally there are diminishing returns",
  "where": "The Hybrid Athlete p.60"
 },
 {
  "id": "X1",
  "area": "hybrid",
  "rule": "Treat all training as one load; train one extreme while recovering from the other.",
  "source": "HA",
  "quote": "an individual can train one extreme while recovering from another.",
  "where": "The Hybrid Athlete p.152"
 },
 {
  "id": "X2",
  "area": "hybrid",
  "rule": "Opposite stressors (long easy vs heavy lifting) go at opposite ends of the week; similar ones (sprints + squats) can share a session.",
  "source": "HA",
  "quote": "it would make sense to place those two workouts at opposite ends of the microcycle",
  "where": "The Hybrid Athlete p.152"
 },
 {
  "id": "X3",
  "area": "hybrid",
  "rule": "Within a session: high-skill/high-intensity first and fresh, low-intensity work last.",
  "source": "HA",
  "quote": "any item from the top of the spectrum belongs first in a workout and should be performed fresh",
  "where": "The Hybrid Athlete p.156"
 },
 {
  "id": "X4",
  "area": "hybrid",
  "rule": "A long low-intensity day 7 does not hurt a heavy day 1.",
  "source": "HA",
  "quote": "provided intensity is low enough, will not compromise strength output on day 1",
  "where": "The Hybrid Athlete p.153"
 },
 {
  "id": "X5",
  "area": "hybrid",
  "rule": "Week shape: higher intensity early in the week, lower later.",
  "source": "HA",
  "quote": "higher intensity early in the week and lower intensity later in the week",
  "where": "The Hybrid Athlete p.199"
 },
 {
  "id": "X6",
  "area": "hybrid",
  "rule": "Runs that hurt lifting most: sprints and hill climbs (type II fibres).",
  "source": "HA",
  "quote": "those runs that heavily engage your type II muscle fibers",
  "where": "The Hybrid Athlete p.104"
 },
 {
  "id": "X7",
  "area": "hybrid",
  "rule": "Count hard bike intervals as strength training (leg load).",
  "source": "HA",
  "quote": "It is critical to treat high intensity cycling intervals as “strength training,”",
  "where": "The Hybrid Athlete p.121"
 },
 {
  "id": "X8",
  "area": "hybrid",
  "rule": "Steady daily mileage plus lifting costs too much; end-load mileage in the week.",
  "source": "HA",
  "quote": "steady weekly mileage and resistance training do not mix, the recovery cost is too high",
  "where": "The Hybrid Athlete p.204"
 },
 {
  "id": "X9",
  "area": "hybrid",
  "rule": "Only keep work that clearly improves the goal: main lift, 1-2 direct accessories, 1-2 structural ones.",
  "source": "HA",
  "quote": "1-2 accessories that absolutely assist the movement",
  "where": "The Hybrid Athlete p.77"
 },
 {
  "id": "X10",
  "area": "hybrid",
  "rule": "HA weekly cardio split: 5-10% high intensity, 15-20% tempo, rest low intensity.",
  "source": "HA",
  "quote": "tempo work 15- 20%",
  "where": "The Hybrid Athlete p.68"
 },
 {
  "id": "X11",
  "area": "hybrid",
  "rule": "HA Z2 fallback: max HR by Tanaka (208 - 0.7 x age), Z2 = 70-75% of it.",
  "source": "HA",
  "quote": "Zone 2 would be 70-75% of this number.",
  "where": "The Hybrid Athlete p.150"
 },
 {
  "id": "X12",
  "area": "hybrid",
  "rule": "Keep freestyle swimming minimal when upper-body pressing strength matters.",
  "source": "HA",
  "quote": "keep swimming to an absolute minimum, particularly the crawl/freestyle",
  "where": "The Hybrid Athlete p.123"
 },
 {
  "id": "X13",
  "area": "hybrid",
  "rule": "When dieting during strength work: lose at most 0.5% bodyweight per week.",
  "source": "SMS",
  "quote": "never exceed a rate of loss of greater than 0.5% body weight per week",
  "where": "Strength Made Simple p.48"
 },
 {
  "id": "K1",
  "area": "season",
  "rule": "Precompetition (within 2 months of first race): one Z3 replaces Z2; Z1 keeps the base; leg ME reduced; strength kept with one session every 7-10 days.",
  "source": "UA",
  "quote": "General or Specific (Hill Bounding) and Core Strength can be maintained with one workout every seven to ten days.",
  "where": "UA book, Ch.12, Skimo Precompetition (Cat 1)"
 },
 {
  "id": "K2",
  "area": "season",
  "rule": "After 4 weeks of Z3, add one short Z4 session a week (30/30s if new).",
  "source": "UA",
  "quote": "After four weeks of Zone 3 workouts, introduce some shorter Zone 4 interval training one day each week.",
  "where": "UA book, Ch.12, Precompetition (Cat 2)"
 },
 {
  "id": "K3",
  "area": "season",
  "rule": "Specificity week for skimo: cut Z3, two Z4 sessions at least 72 h apart.",
  "source": "UA",
  "quote": "For VK or skimo racers, cut all Zone 3 and add a second Zone 4 interval session",
  "where": "UA book, Ch.11, S week"
 },
 {
  "id": "K4",
  "area": "season",
  "rule": "Taper: intensity volume down ~30% week to week; long session ~50% of week.",
  "source": "UA",
  "quote": "Overall volume of intensity should drop about 30 percent from week to week.",
  "where": "UA book, Ch.11, T week"
 },
 {
  "id": "K5",
  "area": "season",
  "rule": "Race week: no strength.",
  "source": "UA",
  "quote": "Strength: No strength this week.",
  "where": "UA book, Ch.11, G week"
 },
 {
  "id": "K6",
  "area": "season",
  "rule": "Race season: plan 1-2 blocks of 2-3 weeks between races to rebuild capacity.",
  "source": "UA",
  "quote": "plan for one or two training blocks of two to three weeks between races",
  "where": "UA book, Ch.12, Race Season"
 },
 {
  "id": "K7",
  "area": "season",
  "rule": "Back-to-back A races: maintenance only between them.",
  "source": "UA",
  "quote": "Maintenance work is all you should plan.",
  "where": "UA book, Ch.12, Scenario Two"
 },
 {
  "id": "K8",
  "area": "season",
  "rule": "Athlete category: Category 1 if under ~400 h/yr focused training over the last two years.",
  "source": "UA",
  "quote": "Have not averaged more than 400 hours per year of focused training",
  "where": "UA book, Ch.11, Step 1"
 },
 {
  "id": "HA-T1",
  "area": "max strength",
  "rule": "Heavy lifting days rotate singles (training max), triples and 4-5s.",
  "source": "HA",
  "quote": "rotate between heavy singles (not a true 1RM, but a training max), heavy triples, and heavy sets of 4 or 5",
  "where": "The Hybrid Athlete p.199"
 },
 {
  "id": "HA-T2",
  "area": "max strength",
  "rule": "Recalibrate maxes every 5-6 weeks from RPE.",
  "source": "HA",
  "quote": "Every 5-6 weeks, maxes should be recalibrated (via RPE adjustments",
  "where": "The Hybrid Athlete p.199"
 },
 {
  "id": "HA-T3",
  "area": "hybrid",
  "rule": "Focus 1 is programmed first; it stands above everything else.",
  "source": "HA",
  "quote": "which stands above all other considerations. As these are the priority, specific s/b/d programming is incorporated FIRST.",
  "where": "The Hybrid Athlete p.198"
 },
 {
  "id": "HA-T4",
  "area": "hybrid",
  "rule": "With strength first, conditioning must not compromise strength.",
  "source": "HA",
  "quote": "keeping the “conditioning” stimulus light enough and targeted enough that it does in no way compromise strength gains or progress.",
  "where": "The Hybrid Athlete p.198"
 },
 {
  "id": "HA-T5",
  "area": "hybrid",
  "rule": "Strength + running: at most 4 running days.",
  "source": "HA",
  "quote": "note the minimal (4) running days",
  "where": "The Hybrid Athlete p.202"
 },
 {
  "id": "HA-T6",
  "area": "endurance",
  "rule": "Easy cycling can replace a recovery run.",
  "source": "HA",
  "quote": "aqua jogging or easy cycling can replace the recovery run on occasion.",
  "where": "The Hybrid Athlete p.202"
 },
 {
  "id": "HA-T7",
  "area": "endurance",
  "rule": "Hard conditioning sessions stay 20-45 min.",
  "source": "HA",
  "quote": "should still be limited to 20-45 minutes per workout",
  "where": "The Hybrid Athlete p.199"
 },
 {
  "id": "H8",
  "area": "hypertrophy",
  "rule": "Back MV about 6 sets/week.",
  "source": "RPW",
  "quote": "6 sets per week are needed to keep back gains from slipping away.",
  "where": "rpstrength.com Back"
 },
 {
  "id": "H9",
  "area": "hypertrophy",
  "rule": "Back MEV about 10 sets/week.",
  "source": "RPW",
  "quote": "at least 10 sets of direct back work per week to make gains",
  "where": "rpstrength.com Back"
 },
 {
  "id": "H10",
  "area": "hypertrophy",
  "rule": "Back MRV 20/25/30 sets at 2/3/4 sessions.",
  "source": "RPW",
  "quote": "With 2 sessions, the average intermediate MRV for back might be around 20 sets per week.",
  "where": "rpstrength.com Back"
 },
 {
  "id": "M1b",
  "area": "ME",
  "rule": "Gym ME progression table, workouts 5-12 (sets, %BW, rest).",
  "source": "UA",
  "quote": "Twelfth workout do six sets with 20 percent of body weight resting 45 seconds.",
  "where": "UA book, Ch.8, Gym-based ME workout"
 },
 {
  "id": "D1",
  "area": "decision",
  "rule": "8-week cycle is 3+1+3+1: build weeks 1-3 and 5-7, recovery weeks 4 and 8.",
  "source": "John",
  "quote": "Chose \"3+1+3+1\" on the macrocycle split card",
  "where": "John, thread decision 10 Dec"
 },
 {
  "id": "C1",
  "area": "decision",
  "rule": "Use UA heart-rate zones; HA formula only until a test exists.",
  "source": "John",
  "quote": "C1 - use UA heart rate zones",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "C2",
  "area": "decision",
  "rule": "UA gates decide when and how much intensity; HA X10 numbers are caps only.",
  "source": "John",
  "quote": "C2 - accepting proposal",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "C3",
  "area": "decision",
  "rule": "HA low hypertrophy dose when focus 1 is endurance; RP MEV-to-MRV when focus 1 is hypertrophy.",
  "source": "John",
  "quote": "C3 - keep HA for time when the 1st priority is endurance work, RP when hypertrophy is first training focus",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "C5",
  "area": "decision",
  "rule": "Recovery weeks: UA 50% endurance volume, SMS 70%/50% lifting loads with same sets; HA pain rule overrides.",
  "source": "John",
  "quote": "C5 - accepting proposal",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "C6",
  "area": "decision",
  "rule": "SMS max-strength progression plus HA no-true-1RM safety rule.",
  "source": "John",
  "quote": "C6 - accepting proposal",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "C7",
  "area": "decision",
  "rule": "Max-strength focus keeps the same strength phase in both mesocycles.",
  "source": "John",
  "quote": "C7 - keep the same phase for both mesocycles",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "C8",
  "area": "decision",
  "rule": "Weight-bearing endurance first (UA); fallback switch to bike when muscle fatigue makes weight-bearing work too much.",
  "source": "John",
  "quote": "C8 - accept proposal, implant in design fallback switch to bike when running/weight bearing exerise is too much due to muscle fatigue",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "C9",
  "area": "decision",
  "rule": "Z3/Z4 and ME at least 72 h apart; heavy leg lifting on the same day as the hard endurance session.",
  "source": "John",
  "quote": "A",
  "where": "John, thread decision 10 Dec 16:43"
 },
 {
  "id": "C10",
  "area": "decision",
  "rule": "Warn when lower-body hypertrophy is combined with uphill endurance.",
  "source": "John",
  "quote": "C10 -  accept proposal",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "C11",
  "area": "decision",
  "rule": "Athlete profile: skimo racer.",
  "source": "John",
  "quote": "C11 skimo racer",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "G3",
  "area": "decision",
  "rule": "ME sets count toward quad and glute weekly sets at factor 0.4.",
  "source": "John",
  "quote": "G3 - count by factor 0.4",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "J1",
  "area": "decision",
  "rule": "Heavy lifting for the same muscle group at least 96 h apart where possible.",
  "source": "John",
  "quote": "spread the heavy lifting per muscle group by 96 h if in any way possible",
  "where": "John, thread decision 10 Dec 16:43"
 },
 {
  "id": "J2",
  "area": "decision",
  "rule": "Z3 gate stays closed until an LT test is logged.",
  "source": "Engine default",
  "quote": "No source covers a missing LT; proposed to John 10 Dec",
  "where": "John, thread decision 10 Dec 16:43, proposed"
 },
 {
  "id": "G1-1",
  "area": "decision",
  "rule": "Focus 1 keeps priority, but recovery spacing beats placing focus 1 early in the week.",
  "source": "John",
  "quote": "keep the focus one a priority but the spacing rule in a recovery sense is more important than \"focus one on monday\"",
  "where": "John, thread decision 10 Dec 16:43"
 },
 {
  "id": "G1-2",
  "area": "decision",
  "rule": "Focus weights 1.0 / 0.6 / 0.3 scale each focus's weekly progression.",
  "source": "John",
  "quote": "training focus system ranking as per previous engine",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "G1-3",
  "area": "decision",
  "rule": "Strength as focus 1: endurance non-interfering, at most 4 running days.",
  "source": "John",
  "quote": "3. confirm",
  "where": "John, thread decision 10 Dec 16:43"
 },
 {
  "id": "G1-4",
  "area": "decision",
  "rule": "Block overlapping focus pairs.",
  "source": "John",
  "quote": "4. confirm",
  "where": "John, thread decision 10 Dec 16:43"
 },
 {
  "id": "G1-5",
  "area": "decision",
  "rule": "Warn: lower-body hypertrophy + uphill endurance; peak aerobic capacity before Z3 gate opens.",
  "source": "John",
  "quote": "5. confirm",
  "where": "John, thread decision 10 Dec 16:43"
 },
 {
  "id": "G1-6",
  "area": "decision",
  "rule": "Maintenance / in season is selectable by the user.",
  "source": "John",
  "quote": "6. make it available to choose by user",
  "where": "John, thread decision 10 Dec 16:43"
 },
 {
  "id": "G4",
  "area": "decision",
  "rule": "Focus definitions as proposed in the rule set (focus table).",
  "source": "John",
  "quote": "G4 - I accept proposed definitions",
  "where": "John, thread decision 10 Dec 16:32"
 },
 {
  "id": "J3",
  "area": "decision",
  "rule": "Weekly endurance volume is capped at 9 h (540 min).",
  "source": "John",
  "quote": "endurance aventually capped at 9h a week",
  "where": "John, thread decision 10 Dec 16:55"
 },
 {
  "id": "J4",
  "area": "decision",
  "rule": "The athlete may pin the two lifting days (e.g. Mon/Thu); the engine accepts any pair at least 72 h apart both ways.",
  "source": "John",
  "quote": "i presumed that lifting would be spaced monday and thursday with 96h rule",
  "where": "John, thread decision 10 Dec 16:55"
 },
 {
  "id": "J5",
  "area": "decision",
  "rule": "Assisted pull-ups are prescribed as assistance weight, anchored on the last logged session (35 kg assist, 3x7).",
  "source": "John",
  "quote": "last session did assisted 35kg with 3 sets of 7 reps",
  "where": "John, thread decision 10 Dec 16:55"
 },
 {
  "id": "J6",
  "area": "decision",
  "rule": "The engine is re-run cycle after cycle; each cycle starts from the state the previous one ended in.",
  "source": "John",
  "quote": "i plan to run this engine over and over again",
  "where": "John, thread decision 10 Dec 16:55"
 },
 {
  "id": "J7",
  "area": "decision",
  "rule": "Session time check: when a lifting session is over the time budget, first switch to alternating sets (switchable: auto/always/never), then cut sets. The time per set is an engine estimate, not from a source.",
  "source": "John",
  "quote": "add a session time check, add as an switch option before cutting",
  "where": "John, thread decision 10 Dec 16:59"
 },
 {
  "id": "J8",
  "area": "decision",
  "rule": "24h shift day: one strength session in the morning only; no endurance, ME or afternoon session that day. Stop at the prescribed RPE.",
  "source": "John",
  "quote": "keep the 24h shift and markings tired,etc from the original app",
  "where": "John, thread decision 10 Dec 2026 17:05 (carried over from skimo-app v2)"
 },
 {
  "id": "J9",
  "area": "decision",
  "rule": "Day after a 24h shift: nothing prescribed except an optional 20-30 min recovery walk.",
  "source": "John",
  "quote": "keep the 24h shift and markings tired,etc from the original app",
  "where": "John, thread decision 10 Dec 2026 17:05 (carried over from skimo-app v2)"
 },
 {
  "id": "J10",
  "area": "decision",
  "rule": "Day before a 24h shift: strength or easy endurance only; no ME, Z3/Z4, hill sprints or long session.",
  "source": "John",
  "quote": "keep the 24h shift and markings tired,etc from the original app",
  "where": "John, thread decision 10 Dec 2026 17:05 (carried over from skimo-app v2)"
 },
 {
  "id": "J11",
  "area": "decision",
  "rule": "When shifts displace sessions: keep priority Strength A, Strength B, hard sessions (ME, Z3/Z4, sprints), long, easy. The two lifts stay at least 48 h apart where possible (96 h preferred, J1); hard sessions stay 72 h apart (C9). Displaced easy minutes are offered as optional sessions no longer than that week's usual easy session. Past and logged days never move; only that week changes; loads do not change.",
  "source": "John",
  "quote": "keep the 24h shift and markings tired,etc from the original app",
  "where": "John, thread decision 10 Dec 2026 17:05 (carried over from skimo-app v2)"
 },
 {
  "id": "J12",
  "area": "decision",
  "rule": "Day tags (24h shift, tired, poor sleep, illness, travel, high stress, underfed, altitude, sore), morning HR and notes are annotation only: they never change a prescription or an estimated max.",
  "source": "John",
  "quote": "keep the 24h shift and markings tired,etc from the original app",
  "where": "John, thread decision 10 Dec 2026 17:05 (carried over from skimo-app v2)"
 },
 {
  "id": "J13",
  "area": "decision",
  "rule": "Recalibration uses SMS p.29, no max formula: at week 5, cycle end or on request, each lift's next block starts from the load of its latest set prescribed at RPE 7 that was rated On target (Had more / Grindy / Missed are shown flagged for the athlete to adjust). The estimated max is set to start load / week-1 percentage so the engine's week 1 prescribes that load (R1). Assisted lifts re-anchor on the logged assistance (J5). Deloads never count. The athlete confirms before anything changes. Replaces the v2 Epley-style estimate, which no source backs (HA p.136 advises against max calculators).",
  "source": "John",
  "quote": "Chose \"SMS: restart at your RPE 7 load\" on the card \"How should the app recalibrate your maxes, now that the formula has no source?\"",
  "where": "John, thread decision 10 Dec 2026 17:58"
 },
 {
  "id": "HA-T8",
  "area": "strength",
  "rule": "Main lifts can be swapped for other basic lifts of the same movement as long as the week's heavy-to-light order holds.",
  "source": "HA",
  "quote": "Please note that nearly any basic lifts can be substituted here, as long as the general “higher intensity early in the week and lower intensity later in the week” concept is maintained.",
  "where": "The Hybrid Athlete p.199"
 },
 {
  "id": "J14",
  "area": "decision",
  "rule": "Exercise switching as in skimo-app v2: any main lift can be swapped for another exercise of the same movement (or a custom one), for today only or from now on. Sets, reps, RPE and week percentages stay the engine's. A swapped exercise has its own load: with no known load, you find your RPE 7 load, and recalibration (J13) sets its start load from it. Swapping back restores the original lift and its max.",
  "source": "John",
  "quote": "i must admit i am missingn the functionality to switch exercises as it was possible in the original app, you think you could add such?",
  "where": "John, thread request 10 Dec 2026 20:50"
 },
 {
  "id": "M10",
  "area": "me",
  "rule": "ME starts after at least four weeks of only Z1-2 base, runs once a week for eight weeks, and is dropped when Z3/Z4 starts.",
  "source": "UA",
  "quote": "Add these workouts after at least four weeks of only Zones 1 and 2 base training. Use them one time per week for eight weeks. The Zones 3 and 4 intensity later will maintain the muscular endurance you build.",
  "where": "UA book, Ch.13, Notes on Adding More Intensity"
 },
 {
  "id": "M11",
  "area": "me",
  "rule": "Without steep (20%+) terrain, outdoor ME uses a small pack of 10-15% bodyweight on less steep ground, treadmill or stairs.",
  "source": "UA",
  "quote": "It can also be used by those who do not have access to steep hills. Don't discount the usefulness of the fire stairs in tall buildings for this type of workout.",
  "where": "UA book, Ch.8, Outdoor ME workout (weighted pack)"
 },
 {
  "id": "M12",
  "area": "me",
  "rule": "The ME progression does not have to run its full eight workouts to give its benefit.",
  "source": "UA",
  "quote": "You do not need to go through the full eight workout progressions to get the benefits.",
  "where": "UA book, Ch.8, Gym ME workout"
 },
 {
  "id": "K9",
  "area": "race",
  "rule": "Taper week: one core strength workout; long session about 50% of the week; all but two sessions in the recovery zone; quick-tempo pick-ups for skimo racers.",
  "source": "UA",
  "quote": "Aim for a long run or ski of around 50 percent of your overall weekly distance/vertical.",
  "where": "UA book, Ch.11, T (Taper) week"
 },
 {
  "id": "K10",
  "area": "race",
  "rule": "Race week: recovery zone only, on no more than four days; two of them get 3-4 accelerations of 30 s with 3 min easy between.",
  "source": "UA",
  "quote": "Do only Recovery Zone this week. No more than four days, just to keep the legs loose.",
  "where": "UA book, Ch.11, G (Goal) week"
 },
 {
  "id": "J15",
  "area": "john",
  "rule": "Ski tours: add one on any day, ahead or afterwards. It counts toward the week's minutes. It replaces the long session when its average HR was in the long session's zone and it lasted at least as long. It counts as the week's ME when ticked; the tick is pre-set at an average uphill grade of 20% or more (vertical over the uphill distance you enter; downhill is ignored). The day after a tour has no hard session and no heavy leg lifting.",
  "source": "John",
  "quote": "agree, change based on avg HR (it has to fall into the zone i was inteded to train at), agree on ME session with cutoff value too, agree about the day after",
  "where": "John, thread decisions 12 Dec 2026"
 },
 {
  "id": "J16",
  "area": "john",
  "rule": "Race date switch: No race (base building), Full UA (precompetition in the last 8 weeks, taper, race week) or Taper and race week only.",
  "source": "John",
  "quote": "perfect, add also just taper and race week, to skip 8w precomp",
  "where": "John, thread decision 12 Dec 2026"
 },
 {
  "id": "J17",
  "area": "john",
  "rule": "In season (touring): lower-body lifts once a week, heavy, 2 sets each (K1, R3 minimum); upper-body lifts stay twice a week.",
  "source": "John",
  "quote": "count that for lower body lifts",
  "where": "John, thread decision 12 Dec 2026"
 },
 {
  "id": "J18",
  "area": "john",
  "rule": "No tests are scheduled. The app prompts an AeT/LT recheck when the last logged test is more than 60 days old.",
  "source": "John",
  "quote": "overkill, ask after 2 months or leave to user to chcek, prompt only to check",
  "where": "John, thread decision 12 Dec 2026"
 },
 {
  "id": "J19",
  "area": "john",
  "rule": "ME defaults to the outdoor uphill version; the gym workout is the fallback, chosen per session with an Outdoor / Gym switch. Uphill work steps from 2x8 min to 40 min over eight workouts (engine estimate between UA's start and end points). You can edit the steps in Setup, e.g. to repeat a step if you are not recovering.",
  "source": "John",
  "quote": "agreed, how do tecord fallback session?",
  "where": "John, thread decisions 12 Dec 2026; default steps are the engine's estimate"
 },
 {
  "id": "J20",
  "area": "john",
  "rule": "Taper week volume is 60% of the last build week (top of the UA recovery-week range); race week is three 30-min recovery sessions plus the race (engine estimates; UA gives no number).",
  "source": "John",
  "quote": "perfect, add also just taper and race week",
  "where": "Engine estimate, accepted by John 12 Dec 2026"
 },
 {
  "id": "E28",
  "area": "endurance",
  "rule": "Train on hills similar to your goal terrain.",
  "source": "UA",
  "quote": "For best results, pick your goals according to what you have available to train on, and then train on hills similar to the goal race.",
  "where": "UA book, Ch.11, Vertical"
 },
 {
  "id": "E29",
  "area": "endurance",
  "rule": "Base weeks accumulate time, distance and vertical in Zones 1-2.",
  "source": "UA",
  "quote": "The accumulation of time, distance, and vertical in the aerobic base intensity, Zones 1 and 2, is the aim.",
  "where": "UA book, Ch.11, B (Base) week"
 },
 {
  "id": "E30",
  "area": "endurance",
  "rule": "Recovery workouts use less steep terrain.",
  "source": "UA",
  "quote": "Terrain should be less steep.",
  "where": "UA book, Ch.11, I/R/S weeks, Recovery workouts"
 },
 {
  "id": "Q1",
  "area": "monitoring",
  "rule": "Grade every workout by how you felt: A = felt like Superman, plenty in reserve; B = good workout, completed with no problem; C = did it but felt flat or off; D = could not finish or had to reduce it; F = could not train (fatigue or illness).",
  "source": "UA",
  "quote": "A useful and simple tool we often use for monitoring training progress is to give each workout a letter grade based on how you feel during the workout and record this value in your log.",
  "where": "UA book, Ch.4, Grading Your Workouts"
 },
 {
  "id": "Q2",
  "area": "monitoring",
  "rule": "More than two Cs in a row, or a C and a D within one week: stop and assess; you are not absorbing the training (load too high or recovery too short).",
  "source": "UA",
  "quote": "A good rule of thumb is that if you have more than two Cs in a row, or a C and D within one week, you need to stop and assess what is going on.",
  "where": "UA book, Ch.4, Grading Your Workouts"
 },
 {
  "id": "J21",
  "area": "john",
  "rule": "Easy and long sessions on the treadmill go at 12-15% incline (15% is your treadmill's maximum), slower so the HR stays in the session's zone; recovery-zone sessions stay flatter (E30). The direction is UA's (E28, E29); the numbers are yours.",
  "source": "John",
  "quote": "find source and cite",
  "where": "John, thread decision 12 Dec 2026, from UA Ch.11"
 },
 {
  "id": "J22",
  "area": "john",
  "rule": "Grade endurance sessions, tours and ME A-F (Q1) by how your legs felt and your watch data. Grades are notes only and never change the plan (as J12); the app flags UA's warning pattern (Q2).",
  "source": "John",
  "quote": "implement, put expalnation into rules",
  "where": "John, thread decision 12 Dec 2026"
 },
 {
  "id": "J23",
  "area": "john",
  "rule": "ME keeps running past UA's eight-week block until the Z3 gate opens (an LT test with a spread of 10% or less, or precompetition with an LT). The gym version follows UA's longer-term table to workout 12 and then repeats it; the outdoor version repeats its last step.",
  "source": "John",
  "quote": "let the ME run until the z3 gate opens",
  "where": "John, thread decision 12 Dec 2026; gym workouts 9-12 from UA Ch.8 (M1b)"
 }
];
