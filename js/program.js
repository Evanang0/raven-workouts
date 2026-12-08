// Raven's program: the single source of truth for sessions, exercises, ladders and texts.
// Edit this file to change the program; the app logic does not need to change.
// Rules from the spec: no squats, lunges or split squats anywhere in this library.

// kbs = kettlebell weights from Settings, ascending (kg)
const kbLabels = (kbs, fmt) => kbs.filter((k) => k > 6).map(fmt);

export const PROGRAM = {
  version: 1,

  phases: [
    { n: 1, name: 'Learn', from: 1, to: 4, sets: 2 },
    { n: 2, name: 'Build', from: 5, to: 16, sets: 3 },
    { n: 3, name: 'Review', from: 17, to: Infinity, sets: 3 },
  ],
  reviewAfter: 16,

  sessions: {
    A: { name: 'Session A', exercises: ['glute_bridge', 'incline_pushup', 'db_rdl', 'db_row', 'dead_bug', 'farmer_carry'], bike: 'bike_steady' },
    B: { name: 'Session B', exercises: ['kb_deadlift', 'db_ohp_seated', 'hip_thrust', 'prone_yt', 'side_plank_knees', 'bird_dog'], bike: 'bike_intervals' },
  },

  // Warm-up and cool-down are checklists. Each item: short detail, picture (fig), steps, stop if, demo search.
  warmup: [
    {
      name: '360° breathing', detail: '5 slow breaths', fig: 'breathing',
      steps: [
        'Lie on your back, knees bent, feet flat. One hand on your belly, one on your lower ribs.',
        'Breathe in through your nose: let your ribs and belly widen in all directions (front, sides and back) and let the pelvic floor gently relax.',
        'Breathe out slowly through pursed lips: feel the pelvic floor and deep belly gently lift and draw in, like zipping up tight jeans.',
        'Repeat for 5 slow breaths. Nothing should feel forced.',
      ],
      stopIf: 'You feel dizzy: breathe normally for a moment.',
      video: '360 breathing postpartum pelvic floor connection',
    },
    {
      name: 'Cat–cow', detail: '6 slow reps', fig: 'cat_cow',
      steps: [
        'On hands and knees: hands under shoulders, knees under hips.',
        'Breathe out and round your back up toward the ceiling, chin toward your chest (cat).',
        'Breathe in and let your belly sink gently while you lift your chest and look slightly forward (cow).',
        'Move slowly between the two, 6 times each way.',
      ],
      stopIf: 'Wrist or back pain: make the movement smaller, or rest on your forearms.',
      video: 'cat cow stretch beginner',
    },
    {
      name: 'Glute bridge, bodyweight', detail: '8 slow reps', fig: 'glute_bridge',
      steps: [
        'Lie on your back, knees bent, feet flat and hip-width apart, arms by your sides.',
        'Breathe out, press through your heels and lift your hips until shoulders, hips and knees are in a line.',
        'Lower slowly. 8 easy reps, just to wake the glutes up.',
      ],
      stopIf: 'Low back pain (not just effort).',
      video: 'glute bridge beginner form',
    },
  ],

  cooldown: [
    {
      name: "Child's pose", detail: '30 s', fig: 'childs_pose',
      steps: [
        'Kneel on the mat, big toes touching, knees as wide apart as feels comfortable.',
        'Sit your hips back toward your heels.',
        'Walk your hands forward and rest your forehead on the floor or a cushion.',
        'Breathe slowly into your back for 30 seconds.',
      ],
      stopIf: 'Knee pain: put a pillow between heels and bum, or skip it.',
      video: 'childs pose beginner',
    },
    {
      name: 'Lying figure-4 hip stretch', detail: '30 s each side', fig: 'figure_four',
      steps: [
        'Lie on your back, knees bent, feet flat.',
        'Cross your right ankle over your left knee and let the right knee fall open.',
        'For more stretch, lift the left foot off the floor and gently pull the left thigh toward you.',
        'Hold 30 seconds, breathing slowly, then switch sides.',
      ],
      stopIf: 'Pain in the hip or knee. A stretch is fine, pain is not.',
      video: 'lying figure 4 stretch',
    },
    {
      name: 'Doorway chest stretch', detail: '30 s each side', fig: 'doorway_stretch',
      steps: [
        'Stand in a doorway. Put your forearm on the door frame, elbow at shoulder height.',
        'Step forward gently with the same-side foot until you feel a stretch across the chest and the front of the shoulder.',
        "Keep your ribs down and don't arch your back.",
        'Hold 30 seconds, then switch sides.',
      ],
      stopIf: 'Tingling in the arm or hand, or pain in the shoulder.',
      video: 'doorway chest stretch',
    },
  ],

  // Effort scale shown after every set. Labels must stay exactly like this.
  effort: {
    1: { emoji: '😌', short: 'Easy', label: 'Easy: could have done lots more' },
    2: { emoji: '🙂', short: 'Good', label: 'Good: could have done 2–4 more' },
    3: { emoji: '😤', short: 'Hard', label: 'Hard: maybe 1 more' },
    4: { emoji: '🛑', short: 'Stop', label: "Couldn't finish / form broke" },
  },

  exercises: {
    glute_bridge: {
      name: 'Glute Bridge', short: 'Glute Bridge',
      trains: 'Glutes, hamstrings; also gently involves the pelvic floor and core.',
      type: 'reps', range: [10, 15], sets: 'phase', rest: 60,
      ladder: (kbs) => ['BW', 'DB 4kg on hips', 'DB 6kg on hips', ...kbLabels(kbs, (k) => `KB ${k}kg on hips`)],
      start: 'BW',
      setup: "Lie on your back on a mat, knees bent, feet flat and hip-width apart, heels about a hand's length from your bum. Arms by your sides.",
      steps: ['Breathe in.', 'Breathe out, press through your heels and lift your hips until your body is a straight line from shoulders to knees.', 'Squeeze your bum for 1 second at the top.', 'Lower slowly over 2–3 seconds.'],
      breathing: 'Exhale as you lift.',
      cues: ['Push through heels', 'Squeeze glutes at top', 'Ribs stay down'],
      mistakes: ['Arching the lower back at the top', 'Pushing through toes', 'Rushing down'],
      easier: 'Smaller range.',
      harder: 'Dumbbell (4 kg → 6 kg) held on the hip bones, then a 3 s pause at the top.',
      stopIf: 'Low back pain (not just effort).',
      video: 'glute bridge beginner form',
    },
    incline_pushup: {
      name: 'Incline Push-up', short: 'Incline Push-up',
      trains: 'Chest, shoulders, triceps, core.',
      type: 'reps', range: [6, 12], sets: 'phase', rest: 75, restText: '60–90 s',
      ladder: () => ['wall', 'kitchen counter', 'table', 'sofa seat', 'knees on floor', 'floor'],
      start: 'kitchen counter',
      setup: 'Hands on the edge of the kitchen counter, slightly wider than shoulders. Walk your feet back until your body is a straight diagonal line. (Use the wall if the counter is too hard.)',
      steps: ['Breathe in and lower your chest toward the counter over 2 seconds.', 'Breathe out and push the counter away until your arms are straight.'],
      breathing: 'Exhale as you push away.',
      cues: ['Body stays one straight line', 'Elbows angle back, not straight out', 'Full range'],
      mistakes: ['Hips sagging or sticking up', 'Elbows flared out to the sides', 'Tiny half-reps'],
      easier: 'Wall.',
      harder: 'Wall → kitchen counter → table → sofa seat → knees on floor → floor.',
      stopIf: 'Shoulder pain or wrist pain.',
      video: 'incline push up kitchen counter beginner',
    },
    db_rdl: {
      name: 'Dumbbell Romanian Deadlift', short: 'DB Romanian Deadlift',
      trains: 'Hamstrings, glutes, back. The main lower-body exercise. A hinge, not a squat: the hips go back, the knees barely bend.',
      type: 'reps', range: [8, 12], sets: 'phase', rest: 90,
      ladder: (kbs) => ['2×2kg', '2×4kg', '2×6kg', ...kbLabels(kbs, (k) => `KB ${k}kg (both hands)`)],
      start: '2×4kg',
      setup: 'Stand tall, feet hip-width apart, a dumbbell in each hand in front of your thighs, knees soft (slightly bent, not locked).',
      steps: ['Breathe in.', 'Push your hips back like closing a car door with your bum, sliding the dumbbells down the front of your legs.', 'Stop when you feel a strong stretch in the back of your thighs or your back would start to round.', 'Breathe out, squeeze your bum and stand back up.'],
      breathing: 'Breathe in on the way down, out on the way up.',
      cues: ['Hips back, not down', 'Dumbbells stay close to legs', 'Back flat, chest proud'],
      mistakes: ['Rounding the back', 'Bending the knees into a squat', 'Going lower than your hamstrings allow'],
      easier: '2 × 2 kg, smaller range.',
      harder: '2 × 6 kg → one kettlebell held with both hands.',
      stopIf: 'Sharp low back pain.',
      video: 'dumbbell romanian deadlift beginner women',
    },
    db_row: {
      name: 'One-arm Dumbbell Row', short: 'One-arm DB Row',
      trains: 'Upper back, lats, biceps. A good counterbalance to carrying and feeding a baby.',
      type: 'reps', range: [8, 12], sets: 'phase', perSide: true, rest: 60,
      ladder: (kbs) => ['2kg', '4kg', '6kg', ...kbLabels(kbs, (k) => `KB ${k}kg`)],
      start: '4kg',
      setup: 'Stand next to a sturdy chair or sofa arm. Put your left hand on it, step your right foot back, and hinge forward so your back is flat. Hold a dumbbell in your right hand, arm hanging straight down.',
      steps: ['Breathe out and pull the dumbbell up toward your hip pocket, elbow close to your body.', 'Pause 1 second.', 'Lower slowly. Do all reps, then switch sides.'],
      breathing: 'Exhale as you pull.',
      cues: ['Pull elbow to hip', 'Shoulder away from ear', "Don't twist the torso"],
      mistakes: ['Shrugging', 'Jerking the weight', 'Twisting to lift'],
      easier: '2 kg.',
      harder: '6 kg → kettlebell.',
      stopIf: 'Pain in the back or shoulder.',
      video: 'one arm dumbbell row bench beginner',
    },
    dead_bug: {
      name: 'Dead Bug', short: 'Dead Bug',
      trains: 'Deep core, coordination. A postpartum-friendly alternative to crunches.',
      type: 'reps', range: [6, 10], sets: 2, perSide: true, rest: 45,
      ladder: () => ['level 1', 'level 2', 'level 3', 'level 4'],
      start: 'level 1',
      setup: 'Lie on your back. Arms pointing straight up to the ceiling, knees bent 90° above your hips ("tabletop" legs).',
      steps: ['Breathe out and slowly reach your right arm back and your left leg out, only as far as your lower back stays gently in contact with the floor.', 'Return.', 'Switch sides. 1 rep = one side.'],
      levels: ['Level 1: arms only', 'Level 2: legs only (heel taps)', 'Level 3: opposite arm + leg', 'Level 4: holding 2 kg dumbbells'],
      breathing: 'Exhale as you reach.',
      cues: ['Low back stays down', 'Move slowly', 'Exhale as you reach'],
      mistakes: ['Back arching off the floor', 'Moving fast', 'Holding your breath'],
      easier: 'Go back one level.',
      harder: 'Next level (see the levels above).',
      stopIf: 'Your belly bulges or domes along the middle line. Go back one level.',
      video: 'dead bug exercise postpartum progression',
    },
    farmer_carry: {
      name: 'Farmer Carry', short: 'Farmer Carry',
      trains: 'Grip, shoulders, core, posture. Basically "carrying shopping and a baby", made stronger.',
      type: 'time', range: [30, 45], cap: 60, sets: 2, rest: 60,
      ladder: () => ['2×2kg', '2×4kg', '2×6kg'],
      start: '2×4kg',
      setup: 'A dumbbell in each hand at your sides, standing tall.',
      steps: ['Walk slowly around the room or hallway for the set time.', 'Stand tall, shoulders down and back.', 'Breathe normally.'],
      breathing: 'Breathe normally the whole time.',
      cues: ['Stand tall', 'Shoulders down', 'Short, steady steps'],
      mistakes: ['Leaning to one side', 'Shrugging', 'Holding your breath'],
      easier: '2 × 2 kg.',
      harder: '2 × 6 kg → longer time (up to 60 s) → kettlebells.',
      stopIf: 'Pain anywhere, or you lose your posture.',
      video: 'farmers carry dumbbell beginner',
    },
    kb_deadlift: {
      name: 'Kettlebell Deadlift', short: 'KB Deadlift',
      trains: 'Glutes, hamstrings, back. Teaches picking things up off the floor safely. A hinge, not a squat: hips go back, shins stay fairly vertical.',
      type: 'reps', range: [8, 12], sets: 'phase', rest: 90,
      // If there is no kettlebell yet, or the lightest is heavier than ~12 kg, start with 2 × 6 kg dumbbells.
      ladder: (kbs) => {
        const k = kbs.filter((x) => x > 0);
        return [...(!k.length || k[0] > 12 ? ['2×6kg DB'] : []), ...k.map((x) => `KB ${x}kg`)];
      },
      setup: 'Kettlebell on the floor between your feet, in line with the middle of your feet. Feet hip-width or slightly wider.',
      steps: ['Push your hips back and reach down to grab the handle with both hands, keeping your back flat.', 'Breathe out, push the floor away and stand up tall, squeezing your bum.', 'Push the hips back again and place the kettlebell down with control.'],
      breathing: 'Exhale as you stand up.',
      cues: ['Hips back, chest proud', 'Push the floor away', "Stand tall, don't lean back"],
      mistakes: ['Rounding the back', 'Turning it into a squat (hips dropping low)', 'Leaning back at the top'],
      easier: 'Put the kettlebell on a sturdy box or thick books so it starts higher.',
      harder: 'Next kettlebell.',
      stopIf: 'Sharp low back pain.',
      video: 'kettlebell deadlift beginner hip hinge',
    },
    db_ohp_seated: {
      name: 'Seated Dumbbell Overhead Press', short: 'Seated DB Press',
      trains: 'Shoulders, triceps, upper back.',
      type: 'reps', range: [8, 12], sets: 'phase', rest: 75, restText: '60–90 s',
      ladder: () => ['2×2kg', '2×4kg', '2×6kg', 'standing 2×6kg'],
      start: '2×2kg',
      setup: 'Sit tall on a sturdy chair without armrests, feet flat. Dumbbells at shoulder height, palms facing forward or facing each other (whatever feels better).',
      steps: ['Breathe out and press the dumbbells straight up.', 'Lower slowly back to shoulder height.'],
      breathing: 'Exhale as you press.',
      cues: ["Ribs down, don't arch", 'Press straight up', 'Slow on the way down'],
      mistakes: ['Arching the lower back', 'Locking out with shrugged shoulders', 'Dropping the weights'],
      easier: 'One arm at a time.',
      harder: '4 kg → 6 kg → standing.',
      stopIf: 'Pinching pain in the shoulder.',
      video: 'seated dumbbell shoulder press beginner',
    },
    hip_thrust: {
      name: 'Hip Thrust on Sofa', short: 'Hip Thrust',
      trains: 'Glutes: the strongest glute exercise in the program.',
      type: 'reps', range: [10, 15], sets: 'phase', rest: 60,
      ladder: (kbs) => ['BW', 'DB 4kg on hips', 'DB 6kg on hips', ...kbLabels(kbs, (k) => `KB ${k}kg on hips`)],
      start: 'BW',
      setup: 'Sit on the floor with your upper back (just below the shoulder blades) against the edge of the sofa seat. Knees bent, feet flat, hip-width. Put the sofa against a wall so it cannot slide.',
      steps: ['Breathe out and drive through your heels to lift your hips until your thighs and torso are level.', 'Chin slightly tucked, squeeze your bum for 1 second.', 'Lower slowly.'],
      breathing: 'Exhale as you lift.',
      cues: ['Chin tucked, eyes forward', 'Push through heels', 'Ribs down at top'],
      mistakes: ['Arching the lower back instead of using the glutes', 'Feet too far away', 'Sofa sliding (put it against a wall)'],
      easier: 'Go back to the floor glute bridge.',
      harder: 'Dumbbell on hips (4 → 6 kg) → kettlebell.',
      stopIf: 'Low back or neck pain.',
      video: 'hip thrust on couch beginner',
    },
    prone_yt: {
      name: 'Prone Y-T Raise', short: 'Prone Y-T Raise',
      trains: 'Upper back and rear shoulders, for posture.',
      type: 'reps', range: [8, 12], sets: 'phase', rest: 45,
      ladder: () => ['BW', '2kg each hand'],
      start: 'BW',
      setup: 'Lie face down on a mat, forehead on a folded towel, arms overhead in a "Y" shape, thumbs pointing up.',
      steps: ['Odd sets: Y (arms overhead, diagonally). Even sets: T (arms straight out to the sides).', 'Breathe out and lift both arms a few centimetres, squeezing the shoulder blades together and down.', 'Hold 2 seconds, lower slowly.'],
      breathing: 'Exhale as you lift.',
      cues: ['Shoulder blades down and together', 'A small lift is enough', 'Neck long'],
      mistakes: ['Lifting the head and chest', 'Shrugging'],
      easier: 'Smaller lift, shorter hold.',
      harder: 'Hold 2 kg dumbbells.',
      stopIf: 'Shoulder or neck pain.',
      video: 'prone Y T raise floor',
    },
    side_plank_knees: {
      name: 'Side Plank from Knees', short: 'Side Plank (knees)',
      trains: 'Obliques and the side core, which matter for carrying things on one hip.',
      type: 'time', range: [15, 30], cap: 45, sets: 2, perSide: true, rest: 45,
      ladder: () => ['knees', 'feet'],
      start: 'knees',
      setup: 'Lie on your side, elbow directly under the shoulder, knees bent behind you so your body is in a line from head to knees.',
      steps: ['Breathe out and lift your hips.', 'Hold for the set time, breathing normally.', 'Switch sides.'],
      breathing: 'Keep breathing normally while you hold.',
      cues: ['Elbow under shoulder', 'Hips forward, not piked back', 'Keep breathing'],
      mistakes: ['Hips sagging', 'Holding your breath'],
      easier: 'Shorter hold.',
      harder: 'Time 15 → 30 s, then from the feet (start back at 15 s).',
      stopIf: 'Belly doming, or shoulder pain.',
      video: 'modified side plank knees beginner',
    },
    bird_dog: {
      name: 'Bird Dog', short: 'Bird Dog',
      trains: 'Deep core, back stability, balance.',
      type: 'reps', range: [6, 8], sets: 2, perSide: true, rest: 45,
      ladder: () => ['2 s holds', '5 s holds'],
      start: '2 s holds',
      setup: 'Hands and knees, hands under shoulders, knees under hips, back flat ("tabletop").',
      steps: ['Breathe out and slowly reach the right arm forward and the left leg back.', 'Hold 2 seconds without the hips tilting.', 'Return and switch. 1 rep = one side.'],
      breathing: 'Exhale as you reach.',
      cues: ['Hips stay level', 'Reach long, not high', 'Move slowly'],
      mistakes: ['Arching the back', 'Lifting the leg too high', 'Rushing'],
      easier: 'Arm only or leg only.',
      harder: '5 s holds.',
      stopIf: 'Low back pain or belly doming.',
      video: 'bird dog exercise beginner',
    },
  },

  // Bike blocks: no automatic progression; the duration follows the phase.
  bike: {
    bike_steady: {
      name: 'Bike: Steady', short: 'Bike',
      byPhase: { 1: { min: 8, max: 8 }, 2: { min: 12, max: 15 }, 3: { min: 15, max: 20 } },
      how: 'Steady: you can talk in full sentences but couldn\'t sing. About 4–5 out of 10.',
      video: 'indoor bike beginner zone 2',
    },
    bike_intervals: {
      name: 'Bike: Intervals', short: 'Bike',
      byPhase: {
        1: { min: 8, max: 8, easyOnly: true },
        2: { min: 12, max: 15, easyOnly: true },
        3: { min: 18, max: 18, intervals: { warm: 5, reps: 5, brisk: 30, easy: 90, cool: 3 } },
      },
      how: 'Easy = fully recovers your breathing. Brisk = breathing hard, can only say a few words, 7 out of 10.',
      video: 'beginner indoor bike intervals',
    },
    bike_bonus: {
      name: 'Bonus Bike', short: 'Bonus Bike',
      byPhase: { 0: { min: 15, max: 30 } },
      how: 'Easy cycling on any other day. Optional, never counts as missed.',
      video: 'indoor bike beginner zone 2',
    },
  },

  // First paragraph of "Copy all", so the text makes sense to any coach or AI assistant.
  context:
    'Context: Raven, 33, ~52 kg, absolute beginner to strength training, 11 months postpartum. ' +
    'Pelvic-floor and core friendly home program: no crunches, sit-ups, full planks or jumping, and no squats, lunges or split squats (she dislikes them; lower body is hip hinges and bridges). ' +
    'She trains at home 2× per week, Session A and B alternating, about 35–40 min, with dumbbells of 2/4/6 kg, kettlebells and an indoor bike. ' +
    'Phases: 1 Learn (sessions 1–4, 2 sets), 2 Build (sessions 5–16, 3 sets, double progression on a load/variant ladder), 3 Review (after session 16). ' +
    "Effort per set instead of RIR: Easy = could have done lots more, Good = could have done 2–4 more (the target), Hard = maybe 1 more, Stop = couldn't finish / form broke. " +
    'Flags are postpartum symptoms she noticed on an exercise (leaking, heaviness/pressure down below, belly doming, pain, dizziness).',
};

export const SYMPTOMS = [
  ['leaking', 'Leaking'],
  ['heaviness', 'Heaviness / pressure down below'],
  ['doming', 'Belly doming / bulging'],
  ['pain', 'Pain'],
  ['dizzy', 'Dizzy'],
  ['other', 'Other'],
];
