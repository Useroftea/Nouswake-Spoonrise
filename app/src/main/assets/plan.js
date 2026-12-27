/* The starting plans. People edit copies of these inside the app; nothing here changes on the phone. */

/* EXERCISES. `fig` names a drawing in figures.js. `t` is [phase 1, phase 2, phase 3], each [sets, reps].
   unit 's' = seconds held, 'each' = per side. */
const EXERCISES={
pushup:{n:'Push-up',fig:'pushup',mus:'Chest, shoulders, triceps',t:[[3,8],[4,10],[4,15]],cue:['Hands just wider than your shoulders','Body in one straight line, stomach tight','Lower until your chest is a fist from the floor','Push the floor away'],easy:'Hands on a bed or a low wall',hard:'Take 3 seconds to go down'},
pike:{n:'Pike push-up',fig:'pike',mus:'Shoulders, triceps',t:[[3,6],[3,8],[4,10]],cue:['Hips high, body like an upside-down V','Lower the top of your head towards the floor','Elbows point back, not out'],easy:'Bend your knees a little',hard:'Put your feet on a step'},
diamond:{n:'Close push-up',fig:'pushup',mus:'Triceps, inner chest',t:[[2,6],[3,8],[3,12]],cue:['Hands close together under your chest','Elbows brush your sides','Keep your hips level'],easy:'Do it from your knees',hard:'Pause for 2 seconds at the bottom'},
dip:{n:'Chair dip',fig:'dip',mus:'Triceps, shoulders',t:[[3,8],[3,10],[4,12]],cue:['Use a heavy chair pushed against a wall','Keep your back close to the seat','Bend your elbows to about 90 degrees, no deeper'],easy:'Bend your knees and keep your feet close',hard:'Straighten your legs'},
squat:{n:'Squat',fig:'squat',mus:'Thighs, glutes',t:[[3,15],[4,18],[4,25]],cue:['Feet as wide as your shoulders','Sit back as if there is a chair behind you','Knees follow your toes','Stand up through your heels'],easy:'Sit down on a real chair and stand up',hard:'Wear a loaded backpack'},
lunge:{n:'Reverse lunge',fig:'lunge',mus:'Thighs, glutes, balance',unit:'each',t:[[3,8],[3,12],[4,14]],cue:['Step one foot back','Lower until the back knee nearly touches','Keep your chest up','Push through the front heel'],easy:'Hold a wall for balance',hard:'Wear a loaded backpack'},
split:{n:'Split squat',fig:'split',mus:'Thighs, glutes',unit:'each',t:[[2,6],[3,8],[4,10]],cue:['Rest your back foot on a low chair','Drop straight down','Front foot stays flat'],easy:'Keep the back foot on the floor',hard:'Hold a loaded backpack'},
bridge:{n:'Glute bridge',fig:'bridge',mus:'Glutes, lower back',t:[[3,12],[3,16],[4,20]],cue:['Lie down with your knees bent','Lift your hips until your body is straight','Squeeze at the top for one second'],easy:'Lift only halfway',hard:'Use one leg at a time'},
calf:{n:'Calf raise',fig:'calf',mus:'Calves',t:[[3,15],[3,20],[4,25]],cue:['Stand tall near a wall','Rise as high as you can','Come down slowly'],easy:'Hold the wall',hard:'One leg on the edge of a step'},
wallsit:{n:'Wall sit',fig:'wallsit',mus:'Thighs',unit:'s',t:[[2,30],[3,40],[3,60]],cue:['Back flat on the wall','Thighs level with the floor','Breathe normally'],easy:'Sit a little higher',hard:'Hold a backpack on your lap'},
row:{n:'Backpack row',fig:'row',mus:'Back, biceps',t:[[3,10],[4,12],[4,15]],cue:['Fill a backpack with books or water bottles','Bend at your hips with a flat back','Pull the bag to your stomach','Lower it slowly'],easy:'Take some weight out',hard:'Add weight, or hold for 2 seconds at the top'},
onerow:{n:'One-arm row',fig:'row',mus:'Back, biceps',unit:'each',t:[[3,8],[3,10],[4,12]],cue:['Rest one hand on a chair','Pull the bag towards your hip','Keep your shoulders level'],easy:'Use a lighter bag',hard:'Use a heavier bag'},
curl:{n:'Backpack curl',fig:'curl',mus:'Biceps, forearms',t:[[3,10],[3,12],[4,15]],cue:['Hold the bag by its top handle','Elbows stay by your sides','Lift, then lower for 3 seconds'],easy:'Use a lighter bag',hard:'One arm at a time'},
superman:{n:'Superman',fig:'superman',mus:'Lower back, rear shoulders',t:[[3,10],[3,14],[3,18]],cue:['Lie on your front, arms ahead','Lift your chest, arms and legs a little','Hold for one second'],easy:'Lift only your arms',hard:'Hold for 3 seconds'},
plank:{n:'Plank',fig:'plank',mus:'Abs, whole core',unit:'s',t:[[3,25],[3,45],[3,60]],cue:['Elbows under your shoulders','Squeeze your stomach and glutes','Do not let your hips drop'],easy:'Put your knees down',hard:'Lift one foot'},
legraise:{n:'Lying leg raise',fig:'legraise',mus:'Lower abs',t:[[3,8],[3,12],[4,15]],cue:['Press your lower back into the floor','Lift your legs until they point up','Lower them slowly, stop before your back lifts'],easy:'Bend your knees',hard:'Lift your hips at the top'},
hollow:{n:'Hollow hold',fig:'hollow',mus:'Abs',unit:'s',t:[[3,15],[3,25],[4,35]],cue:['Lower back flat on the floor','Lift your shoulders and legs','Keep breathing'],easy:'Bend your knees and keep your arms forward',hard:'Rock gently'},
bicycle:{n:'Bicycle crunch',fig:'bicycle',mus:'Abs, sides',t:[[3,16],[3,24],[4,30]],cue:['Hands beside your head, do not pull your neck','Turn your elbow towards the opposite knee','Go slowly'],easy:'Keep one foot on the floor',hard:'Pause on each side'},
climber:{n:'Mountain climber',fig:'climber',mus:'Abs, heart and lungs',unit:'s',t:[[3,20],[3,30],[4,40]],cue:['Start as in a push-up','Bring one knee forward, then the other','Keep your hips low'],easy:'Walk the feet slowly',hard:'Go faster'},
knees:{n:'High knees',fig:'knees',mus:'Heart and lungs, legs',unit:'s',t:[[3,25],[3,35],[4,45]],cue:['Run on the spot','Lift your knees to hip height','Land softly'],easy:'March instead of running',hard:'Pump your arms harder'}};
/* the mistake most people make, shown in the tutorial */
const BAD={pushup:'Hips sagging, or elbows flaring straight out to the sides.',pike:'Bending the back instead of keeping the hips high.',diamond:'Letting the elbows drift outwards.',dip:'Going too deep, which strains the shoulders.',squat:'Heels lifting, or knees falling inwards.',lunge:'Leaning forward and pushing off the back foot.',split:'Putting weight on the back foot.',bridge:'Arching the lower back instead of squeezing the glutes.',calf:'Bouncing. Go up, pause, come down slowly.',wallsit:'Hands pushing on the knees.',row:'Rounding the back. Keep it flat like a table.',onerow:'Twisting the body to lift the bag.',curl:'Swinging the hips to lift the bag.',superman:'Throwing the head back. Look at the floor.',plank:'Hips too high, or dropping towards the floor.',legraise:'Lower back lifting off the floor.',hollow:'Holding the breath.',bicycle:'Pulling the neck with the hands.',climber:'Hips bouncing up with each step.',knees:'Landing hard on flat heels.'};
const PHASES=['Weeks 1–4 · learn the moves','Weeks 5–8 · build','Weeks 9–12 · push'];
/* 0 = Sunday. walk = minutes of walking */
const WORKOUTS={
1:{n:'Push and abs',ex:['pushup','pike','dip','plank','legraise']},
2:{n:'Walk',walk:30,ex:[]},
3:{n:'Legs and abs',ex:['squat','lunge','bridge','calf','bicycle']},
4:{n:'Walk',walk:30,ex:[]},
5:{n:'Back, arms and abs',ex:['row','onerow','superman','curl','hollow']},
6:{n:'Full body',ex:['squat','pushup','row','split','climber','plank']},
0:{n:'Rest',ex:[]}};

/* MEALS. p = protein in grams, rounded estimates for one normal portion. */
const SLOTS=['Breakfast','Lunch','Snack','Dinner'];
const MEALS={
1:[{t:'Kola kenda and 2 boiled eggs',p:16,d:'Gotukola kenda with a little coconut milk. Add a banana.'},{t:'Red rice, dhal, tuna curry, gotukola sambol',p:38,d:'One and a half cups of rice, a palm-size piece of fish, plenty of greens.'},{t:'Boiled chickpeas with coconut',p:12,d:'One cup, tempered with onion, curry leaves and chilli.'},{t:'String hoppers, dhal and egg curry',p:22,d:'8 to 10 string hoppers and 2 eggs. Go light on the pol sambol.'}],
2:[{t:'Mung kiribath-style with banana',p:15,d:'Boiled green gram with a little scraped coconut.'},{t:'Red rice, chicken curry, mukunuwenna, beetroot',p:40,d:'Two pieces of chicken without skin.'},{t:'Curd or yoghurt with papaya',p:7,d:'Plain curd. A little kithul treacle is fine.'},{t:'Roti with sprats and vegetable curry',p:24,d:'2 atta or kurakkan rotis with dried sprats, rinsed well to cut the salt.'}],
3:[{t:'Kurakkan roti with egg and katta sambol',p:17,d:'2 small rotis and 2 eggs.'},{t:'Red rice, dhal, grilled fish, kankun',p:38,d:'Squeeze lime over the greens; it helps your body take in the iron.'},{t:'Peanuts and a king coconut',p:8,d:'One handful of roasted peanuts, without extra salt.'},{t:'Vegetable soup, bread and 2 eggs',p:22,d:'Carrot, leeks, beans and dhal in one pot.'}],
4:[{t:'Oats with milk, dates and banana',p:14,d:'Half a cup of oats and 3 dates.'},{t:'Red rice, beef or chicken curry, carrot sambol',p:38,d:'Lean pieces. Red meat once or twice a week is enough.'},{t:'Boiled mung or cowpea',p:13,d:'One cup with a little coconut and onion.'},{t:'Pittu with fish curry and greens',p:28,d:'One cup of pittu, more curry than pittu.'}],
5:[{t:'String hoppers, dhal and a boiled egg',p:16,d:'Kiri hodi made thin. Papaya after.'},{t:'Friday rice: chicken, salad and raita',p:38,d:'Enjoy it. Use a normal plate and fill a quarter of it with salad.'},{t:'Guava or orange, and peanuts',p:8,d:'Fruit with vitamin C and a handful of nuts.'},{t:'Red rice, dhal, sprats and mallum',p:26,d:'A lighter dinner after a bigger lunch.'}],
6:[{t:'Kola kenda, bread and egg omelette',p:18,d:'Onion, green chilli and tomato in the omelette.'},{t:'Red rice, prawn or fish curry, murunga leaves',p:36,d:'Murunga leaves are rich in iron and calcium.'},{t:'Yoghurt and banana',p:6,d:'Good after the full-body workout.'},{t:'Kottu at home with chicken and vegetables',p:34,d:'Half roti, half vegetables, little oil.'}],
0:[{t:'Hoppers with egg and dhal',p:17,d:'1 egg hopper and 2 plain hoppers.'},{t:'Red rice, polos curry, dhal, fish',p:34,d:'Polos is filling and full of fibre.'},{t:'Boiled chickpeas or corn',p:10,d:'One cup.'},{t:'Chicken and vegetable soup with bread',p:28,d:'Cook extra for Monday.'}]};
const FOOD_RULES=[['Half vegetables and fruit','A quarter rice or roti, a quarter fish, chicken, egg or dhal.'],['Protein at every meal','Hair and muscle are both built from it.'],['Iron with something sour','Greens, dhal and fish with lime, tomato or orange.'],['Tea away from meals','Wait about an hour; tea blocks some of the iron. Cut the sugar down slowly.'],['Finish eating 2 hours before bed','You will sleep better.']];
const SHOPPING={'Protein':['Eggs, 20','Fish, 1 kg','Chicken, 1 kg','Dhal, 1 kg','Chickpeas, 500 g','Mung, 500 g','Sprats, 200 g','Peanuts, 250 g'],'Rice and grains':['Red rice, 3 kg','Kurakkan or atta flour, 1 kg','String hopper flour, 1 kg','Oats, 500 g'],'Vegetables and greens':['Gotukola, 2 bunches','Mukunuwenna or kankun, 2 bunches','Murunga leaves','Carrot and beetroot','Beans and leeks','Onion, tomato, green chilli, lime'],'Fruit and dairy':['Bananas','Papaya','Guava or orange','Curd or yoghurt','Dates']};

/* THE DAY. `a` hangs a block on a prayer (o = minutes after azan, i = minutes after iqama); `at` is a clock time. */
const BLOCKS=[
{id:'wake',n:'Wake up, water, wudu',k:'sleep',a:'fajr',o:-10,m:10},
{id:'quran',n:'Qur’an and morning adhkar',k:'salah',a:'fajr',i:12,m:15},
{id:'move',n:'Workout',k:'body',a:'sunrise',o:-20,m:35},
{id:'bfast',n:'Breakfast',k:'food',at:'07:15',m:25},
{id:'code',n:'Coding without AI',k:'learn',at:'08:30',m:30},
{id:'work1',n:'Deep work',k:'work',at:'09:00',m:180},
{id:'lunch',n:'Lunch and a short rest',k:'food',a:'dhuhr',i:15,m:45},
{id:'work2',n:'Work',k:'work',at:'13:45',m:105},
{id:'snack',n:'Snack, stretch, daylight',k:'food',a:'asr',i:12,m:20},
{id:'work3',n:'Finish work, plan tomorrow',k:'work',at:'16:30',m:60},
{id:'teach',n:'Teach your siblings',k:'family',a:'maghrib',i:15,m:40},
{id:'dinner',n:'Dinner with family',k:'food',a:'isha',i:15,m:35},
{id:'arabic',n:'Arabic words and sentences',k:'learn',a:'isha',i:50,m:25},
{id:'rest',n:'Free time',k:'family',a:'isha',i:75,m:25},
{id:'phone',n:'Phone on charge, outside the room',k:'sleep',at:'21:15',m:30},
{id:'sleep',n:'Sleep',k:'sleep',at:'21:45',m:0}];
const FOCUS=['Fix your sleep time. Everything else is a bonus this week.','Same sleep time, phone out of the room every night.','Do every workout, even a short one.','Protein at all four meals.','Add reps. Beat last week by one.','Code without AI on every work day.','Pray in jamaah as often as you can.','Write your own Arabic sentence every day.','Slow the lowering part of each exercise.','Explain one part of your own project out loud.','Hold your routine on busy days too.','Finish strong, then plan your next 12 weeks.'];

/* CODING. Three lessons a week. Every one ends with doing it without AI. */
const LESSONS=[
['How code runs','Explain what happens from pressing Run to seeing output','Variables and types: write 10 examples and say why each type fits','Conditions: write a grade calculator'],
['Loops and functions','Print a times table with a loop','Write 5 small functions with parameters and return values','Explain scope using one of your own functions'],
['Arrays and objects','Find the largest number without a built-in','Store 5 students as objects and filter them','Explain by value and by reference with a drawing'],
['Problem solving','Reverse a string by hand','Count how often each word appears','Solve FizzBuzz, then explain it out loud'],
['Object-oriented basics','Write a class with a constructor and 2 methods','Explain inheritance and interfaces with a real example','Find a class in your own project and explain each line'],
['The web','Draw what happens when you open a website','Write a page with a form in HTML and CSS','Read the form with JavaScript and check the input'],
['Backend and APIs','Explain GET, POST, status codes and JSON','Write one endpoint that returns a list','Call it from a page and show the result'],
['Databases','Design tables for a small shop','Write SELECT, WHERE, JOIN and GROUP BY by hand','Explain keys, indexes and normalisation'],
['Git and debugging','Branch, commit, merge and fix a conflict','Find a bug using a debugger, without AI','Read an old commit of yours and explain it'],
['Data structures','Build a stack and a queue','Write binary search','Explain Big O with 3 examples from your code'],
['Your own project','Draw the architecture of one real project','Rebuild one feature without AI','Write a README that explains how it works'],
['Interview practice','Answer 10 interview cards out loud','Solve 2 easy problems with a 25-minute timer','Record a 3-minute explanation of your project']];
const QUESTIONS=[
['What is the difference between a compiler and an interpreter?','A compiler translates the whole program before it runs. An interpreter runs it piece by piece. Many languages, such as Java, do some of both.'],
['What is a variable’s scope?','The part of the program where that variable can be used.'],
['Pass by value or by reference: what changes?','By value, the function gets a copy. By reference, it works on the original, so changes are seen outside.'],
['What are the four ideas of object-oriented programming?','Encapsulation, abstraction, inheritance and polymorphism.'],
['Class or object?','A class is the plan. An object is one real thing made from that plan.'],
['Interface or abstract class?','An interface says what a class must do. An abstract class can also hold shared code and state.'],
['What is polymorphism?','One name, many behaviours: the same call does what fits the actual object.'],
['Array or linked list?','An array finds an item by index quickly. A linked list adds or removes at a known place quickly but must be walked to find items.'],
['Stack or queue?','A stack is last in, first out. A queue is first in, first out.'],
['What does O(n) mean?','The work grows in step with the size of the input.'],
['Why is binary search fast?','It halves a sorted list at each step, so it takes O(log n).'],
['What is recursion, and what must it have?','A function that calls itself. It needs a base case that stops it.'],
['What is a hash map?','Pairs of keys and values. A hash of the key gives its place, so lookups are O(1) on average.'],
['What happens when you type a web address?','DNS finds the server’s address, a secure connection opens, the browser sends a request, the server answers, and the browser draws the page.'],
['GET or POST?','GET asks for data and should change nothing. POST sends data to create or change something.'],
['What do 200, 404 and 500 mean?','200 is success, 404 is not found, 500 is an error on the server.'],
['What is REST?','A style of API where addresses name things and HTTP methods say what to do with them.'],
['Authentication or authorisation?','Authentication checks who you are. Authorisation checks what you may do.'],
['How should passwords be stored?','Hashed with a slow, salted algorithm such as bcrypt or Argon2. Never as plain text.'],
['What is SQL injection, and how do you stop it?','Input that becomes part of the query. Use prepared statements with parameters.'],
['Primary key or foreign key?','A primary key identifies a row. A foreign key points to a row in another table.'],
['INNER JOIN or LEFT JOIN?','INNER keeps only matching rows. LEFT keeps every row from the left table, with nulls where nothing matches.'],
['What does an index do?','It makes finding rows faster, but uses space and slows writes a little.'],
['What is a transaction?','A group of changes that all happen or none do.'],
['Merge or rebase in Git?','Merge joins two histories with a new commit. Rebase replays your commits on top of another branch.'],
['== or === in JavaScript?','=== compares value and type. == converts types first, which can surprise you.'],
['What is a promise?','An object for a result that will come later. It is pending, then fulfilled or rejected.'],
['What does async and await do?','It lets you write code that waits for promises as if it were step by step.'],
['Process or thread?','A process has its own memory. Threads share the memory of one process.'],
['How do you debug something you did not write?','Reproduce it, read the error, narrow down where it starts, check one guess at a time, then fix and test.'],
['How do you use AI in your work?','Say it honestly: for drafts and ideas, and you review, test and can explain every line you keep.'],
['Tell me about a project you built.','Say the problem, your part, one hard decision, and the result. Keep it under two minutes.']
].map(([q,a],i)=>({id:'q:'+i,q,a}));
