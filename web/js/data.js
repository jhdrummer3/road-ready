// Road Ready: the game's data. Vehicles, story, achievements, test
// questions and jobs. Plain data only, so it is easy to add more later.
"use strict";

const RR_DATA = {};

// ---------------------------------------------------------------- vehicles
// accel: miles per hour gained each second at full gas.
// brake: miles per hour lost each second at full brake.
// top: top speed in miles per hour. sound: which engine sound it uses.
RR_DATA.vehicles = [
  { id: "hatch", kind: "car", name: "Rusty Hatchback", price: 1800, top: 85, accel: 6, brake: 16,
    sound: "engine_car", horn: "horn_car",
    about: "A small used hatchback with 160,000 miles on it. Slow, but it starts every time." },
  { id: "sedan", kind: "car", name: "Family Sedan", price: 5200, top: 105, accel: 8, brake: 18,
    sound: "engine_car", horn: "horn_car",
    about: "A comfortable four door sedan. Smooth, quiet and good on gas." },
  { id: "pickup", kind: "car", name: "Work Pickup", price: 9800, top: 100, accel: 8, brake: 17,
    sound: "engine_sport", horn: "horn_car",
    about: "A full size pickup with a V8. Delivery jobs pay 20 percent more in it.", payBonus: 1.2 },
  { id: "coupe", kind: "car", name: "Sports Coupe", price: 24000, top: 150, accel: 14, brake: 22,
    sound: "engine_sport", horn: "horn_car",
    about: "A loud two door sports car. Very fast. Watch the speed limit." },
  { id: "chevy", kind: "car", name: "Chevy Impala", price: 12500, top: 120, accel: 10, brake: 19,
    sound: "engine_chevy", horn: "horn_car",
    about: "A roomy Chevy full-size sedan built for smooth highway cruising. Delivery jobs pay 15 percent more in it.", payBonus: 1.15 },
  { id: "ford", kind: "car", name: "Ford Mustang GT", price: 28000, top: 160, accel: 15, brake: 22,
    sound: "engine_ford", horn: "horn_car",
    about: "A classic Ford V8 muscle coupe with sharp handling and punchy acceleration." },
  { id: "corvette", kind: "car", name: "Corvette Stingray", price: 36000, top: 175, accel: 16, brake: 24,
    sound: "engine_corvette", horn: "horn_car",
    about: "An iconic American V8 sports car with a deep rumble and blistering speed." },
  { id: "daycab", kind: "truck", name: "Ray's Old Day Cab", price: 4500, top: 68, accel: 3, brake: 10,
    sound: "engine_truck", horn: "horn_truck",
    about: "A tired but honest semi truck tractor. Uncle Ray will sell it to you cheap." },
  { id: "boxtruck", kind: "truck", name: "Box Truck", price: 16000, top: 72, accel: 4, brake: 11,
    sound: "engine_truck", horn: "horn_truck",
    about: "A 26 foot box truck. Easy to drive in town. Hauls pay 10 percent more.", payBonus: 1.1 },
  { id: "sleeper", kind: "truck", name: "Highway Sleeper", price: 48000, top: 75, accel: 3.5, brake: 11,
    sound: "engine_truck", horn: "horn_truck",
    about: "A big modern semi with a sleeper cab. Hauls pay 40 percent more.", payBonus: 1.4 },
  { id: "heavy", kind: "truck", name: "Heavy Hauler", price: 95000, top: 70, accel: 3, brake: 12,
    sound: "engine_truck", horn: "horn_truck",
    about: "A heavy duty truck for the biggest loads in the county. Hauls pay double.", payBonus: 2 },
];
// Uncle Ray's company truck, used for hauls before you own a truck.
RR_DATA.companyTruck = { id: "company", kind: "truck", name: "Ray's Hauling company truck", price: 0,
  top: 68, accel: 3, brake: 10, sound: "engine_truck", horn: "horn_truck",
  about: "Uncle Ray's company truck. You keep half the pay." };
// The driving school's cars for lessons and tests.
RR_DATA.schoolCar = { id: "schoolcar", kind: "car", name: "driving school car", price: 0,
  top: 90, accel: 7, brake: 18, sound: "engine_car", horn: "horn_car", about: "" };
RR_DATA.schoolTruck = { id: "schooltruck", kind: "truck", name: "driving school truck", price: 0,
  top: 65, accel: 3, brake: 10, sound: "engine_truck", horn: "horn_truck", about: "" };

// ------------------------------------------------------------------ prices
RR_DATA.prices = {
  startMoney: 3000,
  carSchool: 250,      // driving lessons and road test
  licenseFee: 40,
  cdlSchool: 1100,     // CDL training and tests
  cdlFee: 100,
  cdlBonus: 1500,      // Uncle Ray's welcome bonus when you get your CDL
  companyShare: 0.5,   // part of the pay you keep in Ray's company truck
  apartmentRent: 350,  // first month and lease security deposit
  bankBonus: 25,       // checking account welcome bonus
};

// ------------------------------------------------------------ achievements
RR_DATA.achievements = [
  { id: "seat", name: "Behind the Wheel", about: "Get into a vehicle for the first time." },
  { id: "belt", name: "Click It", about: "Buckle your seat belt." },
  { id: "ignition", name: "Ignition", about: "Start an engine." },
  { id: "horn", name: "Beep Beep", about: "Sound the horn." },
  { id: "lesson1", name: "First Lesson", about: "Finish your first driving lesson." },
  { id: "written", name: "Book Smart", about: "Pass the written driving test." },
  { id: "perfectTest", name: "Top of the Class", about: "Get every answer right on a written test." },
  { id: "license", name: "Licensed Driver", about: "Earn your driver's license." },
  { id: "testdrive", name: "Kick the Tires", about: "Take a vehicle for a test drive." },
  { id: "firstCar", name: "First Wheels", about: "Buy your first car." },
  { id: "firstJob", name: "First Paycheck", about: "Finish your first delivery job." },
  { id: "smooth", name: "Smooth Operator", about: "Finish a drive with a perfect score of 100." },
  { id: "stops10", name: "Full and Complete Stop", about: "Stop correctly at 10 stop signs." },
  { id: "pretrip", name: "Walkaround", about: "Pass the truck pre-trip inspection." },
  { id: "cdlWritten", name: "Air Brake Expert", about: "Pass the CDL written test." },
  { id: "cdl", name: "Commercial Driver", about: "Earn your CDL, the commercial driver's license." },
  { id: "firstHaul", name: "First Haul", about: "Finish your first truck haul." },
  { id: "ownTruck", name: "Owner Operator", about: "Buy a truck of your own." },
  { id: "collector", name: "Collector", about: "Own four vehicles at once." },
  { id: "rich", name: "Five Figures", about: "Have 10,000 dollars or more." },
  { id: "miles", name: "Road Warrior", about: "Drive 50 miles in total." },
  { id: "story", name: "To Be Continued", about: "Finish the story so far." },
  { id: "renter", name: "Home Lease", about: "Rent your apartment in Cedar Falls." },
  { id: "hired", name: "On the Payroll", about: "Apply and get hired at a job." },
  { id: "banked", name: "Bank Account Open", about: "Rent an apartment, get a job, and open a bank account." },
  { id: "phone", name: "Connected", about: "Buy an in-game phone and make your first call." },
];

// ------------------------------------------------------------------- story
// Each chapter has a scene (read once when it starts) and a goal.
// done(state) says when the chapter is finished.
RR_DATA.story = [
  { title: "Chapter 1: New in Town",
    goal: "Go to the driving school. Take your lessons and earn your driver's license.",
    scene: [
      "You step off the bus in Cedar Falls with one suitcase and 3,000 dollars in savings.",
      "Your Uncle Ray meets you at the station. He has run Ray's Hauling for thirty years.",
      "\"I've got more freight than drivers,\" he says. \"Get your license, then your CDL, and there's a seat in one of my trucks for you.\"",
      "\"First things first. The driving school is on Main Street. Go see Instructor Diaz.\"",
    ],
    done: s => s.licenses.car },
  { title: "Chapter 2: Wheels of Your Own",
    goal: "Visit the car lot. Test drive a car, then buy one.",
    scene: [
      "Instructor Diaz hands you your new driver's license. \"Drive like your grandmother is watching,\" she says.",
      "Uncle Ray calls. \"Congratulations! You'll need your own car to get around. Rosa at the car lot is honest. Tell her I sent you.\"",
      "\"And always test drive before you buy. Listen to the engine.\"",
    ],
    done: s => s.owned.some(id => vehicleById(id).kind === "car") },
  { title: "Chapter 3: Earning Your Keep",
    goal: "Finish 3 delivery jobs from the job board to save money for CDL school.",
    scene: [
      "Your new car sits outside your apartment. It's yours. The keys feel heavy in your hand.",
      "But CDL school costs 1,200 dollars, and your savings are running low.",
      "Ray says, \"Check the job board. Folks always need pizza and parcels delivered. Drive clean and they'll pay well.\"",
    ],
    done: s => s.stats.carJobs >= 3 },
  { title: "Chapter 4: Big Rig Dreams",
    goal: "Go back to the driving school. Pass CDL training and earn your CDL.",
    scene: [
      "You've got money in your pocket and a few hundred miles under your belt.",
      "Instructor Diaz smiles when you walk in. \"Ready for the big one? A truck is not a car. It takes longer to stop, longer to speed up, and it needs room to turn.\"",
      "\"You'll learn the pre-trip inspection, air brakes, and the road test. Then the CDL is yours.\"",
    ],
    done: s => s.licenses.cdl },
  { title: "Chapter 5: Your Own Rig",
    goal: "Haul freight in Ray's company truck from the job board, and save up to buy a truck of your own.",
    scene: [
      "Ray shakes your hand hard. \"A real truck driver in the family!\"",
      "\"You can drive my company truck for now. You keep half the pay. But a driver with a truck of their own keeps it all.\"",
      "He hands you an envelope. \"And here's a 1,500 dollar welcome bonus. Don't spend it on snacks.\"",
      "\"My old day cab is at the truck dealer. Test drive it. It's yours for 4,500 dollars when you're ready.\"",
    ],
    done: s => s.owned.some(id => vehicleById(id).kind === "truck") },
  { title: "Chapter 6: Ray's Hauling",
    goal: "Finish a haul in your own truck.",
    scene: [
      "The truck is yours. You sit in the cab and listen to the diesel idle.",
      "Ray pats the door. \"Now you're an owner operator. One more thing. Take a load out in your own truck, and come see me after.\"",
    ],
    done: s => s.stats.ownTruckHauls >= 1 },
  { title: "The Story So Far",
    goal: "You've finished the story so far. Keep driving, earning and collecting vehicles. More chapters are coming.",
    scene: [
      "You park at the Ray's Hauling yard as the sun goes down.",
      "Ray is waiting with two cups of coffee. \"I'm getting old,\" he says. \"I need a partner I can trust. Somebody who knows the road.\"",
      "He slides a folder across the hood of your truck. The cover says: Ray and Family Hauling.",
      "\"Think it over. There's a long road ahead.\"",
      "To be continued.",
    ],
    done: () => false },
];

// ----------------------------------------------------------- written tests
// a: the answer choices. c: the right one (counting from 0). why: said after.
RR_DATA.carTest = [
  { q: "What must you do at a stop sign?", a: ["Slow down and go if it looks clear", "Come to a full stop, then go when it is safe", "Honk and keep going"], c: 1,
    why: "Always come to a full and complete stop at a stop sign." },
  { q: "A traffic light is yellow. What does it mean?", a: ["Speed up to beat the red", "The light is about to turn red. Stop if you safely can", "Go, the way is clear"], c: 1,
    why: "Yellow means the light is about to turn red." },
  { q: "When should you use your turn signal?", a: ["Only when other cars are close", "Before every turn or lane change", "Only on the highway"], c: 1,
    why: "Signal before every turn and lane change, even if no one is around." },
  { q: "What is the usual speed limit in a school zone when children are present?", a: ["20 miles per hour", "35 miles per hour", "45 miles per hour"], c: 0,
    why: "School zones are usually 20 miles per hour, sometimes 15 or 25." },
  { q: "A pedestrian is in a crosswalk ahead of you. What do you do?", a: ["Stop and let them cross", "Go around them", "Honk so they hurry"], c: 0,
    why: "Pedestrians in a crosswalk always have the right of way." },
  { q: "How far behind the car ahead should you stay in good weather?", a: ["One second", "At least three seconds", "As close as you can"], c: 1,
    why: "Keep at least three seconds of space. More in rain or snow." },
  { q: "Before you shift out of park, what should you do?", a: ["Press the brake pedal", "Press the gas pedal", "Turn on the radio"], c: 0,
    why: "Keep your foot on the brake when you shift out of park." },
  { q: "When must you wear a seat belt?", a: ["Only on the highway", "Every time you drive", "Only at night"], c: 1,
    why: "Buckle up every time, before you start driving." },
  { q: "You see a sign that says Speed Limit 35. How fast may you drive?", a: ["35 or less", "Up to 45", "Any speed if the road is empty"], c: 0,
    why: "The speed limit is the most you may drive. Go slower when conditions are bad." },
  { q: "What should you do before turning right at a corner?", a: ["Speed up", "Slow down and signal right", "Move to the left lane"], c: 1,
    why: "Slow down and signal before you turn." },
  { q: "An emergency vehicle with lights and siren comes up behind you. What do you do?", a: ["Pull over to the right and stop", "Speed up to stay ahead", "Stop right where you are in the lane"], c: 0,
    why: "Pull to the right edge of the road and stop until it passes." },
  { q: "What does a solid red traffic light mean?", a: ["Slow down", "Stop and wait for green", "Go if no one is coming"], c: 1,
    why: "A solid red light means stop and stay stopped until it turns green." },
];

RR_DATA.cdlTest = [
  { q: "Before driving a truck, what must you always do?", a: ["A pre-trip inspection", "Fill the fuel tank", "Wash the windows"], c: 0,
    why: "Federal rules say you must inspect your vehicle before every trip." },
  { q: "What is the least tread depth allowed on a steer tire, the front tires?", a: ["2 thirty-seconds of an inch", "4 thirty-seconds of an inch", "1 sixteenth of an inch"], c: 1,
    why: "Steer tires need at least 4/32 inch of tread. Other tires need 2/32." },
  { q: "At what air pressure should the low air pressure warning come on?", a: ["Before it drops below 60 psi", "At 20 psi", "At 100 psi"], c: 0,
    why: "The low air warning must come on before pressure drops below 60 psi." },
  { q: "Why does a loaded truck need more room to stop than a car?", a: ["It is heavier, so it takes longer to stop", "Its brakes are weaker on purpose", "It doesn't. They stop the same"], c: 0,
    why: "More weight means more distance to stop. Leave lots of space." },
  { q: "When making a right turn in a truck, what should you do?", a: ["Swing wide to the left first", "Turn slowly and keep the rear of the trailer close to the curb", "Turn fast to get it over with"], c: 1,
    why: "Turn slowly and don't swing left first, or cars may slip in on your right." },
  { q: "How much following distance should a truck keep at speeds under 40 miles per hour?", a: ["One second for every 10 feet of vehicle length", "Two seconds total", "Half a second"], c: 0,
    why: "Keep one second for every 10 feet of length, and add one second above 40." },
  { q: "What does a weigh station sign that says Open mean for a truck?", a: ["Trucks must pull in to be weighed", "Only buses stop", "It's a rest area"], c: 0,
    why: "When the weigh station is open, trucks must pull in." },
  { q: "What should you do if your brakes get very hot on a long downhill?", a: ["Use a lower gear and go slower", "Ride the brakes the whole way", "Shift to neutral to coast"], c: 0,
    why: "Use a low gear and a slow, safe speed. Never coast in neutral." },
  { q: "How far does a combination vehicle's air pressure leak in one minute with the engine off and brakes released?", a: ["No more than 3 psi", "Up to 20 psi", "Any amount is fine"], c: 0,
    why: "A combination vehicle may lose no more than 3 psi in one minute." },
  { q: "Where are a truck's biggest blind spots?", a: ["Right side, right behind, and just in front of the cab", "Only on the left", "Trucks have no blind spots"], c: 0,
    why: "The no-zones are along the right side, right behind and just in front of the cab." },
];

// --------------------------------------------------- pre-trip inspection
// Each step: what you check, choices, which one is right.
RR_DATA.pretrip = [
  { q: "You open the hood. The engine oil is below the add mark on the dipstick. What do you do?", a: ["Add oil before driving", "Drive anyway, it's fine"], c: 0,
    why: "Oil must be between the add and full marks." },
  { q: "You check the left steer tire. The tread is 3/32 of an inch deep. Is it safe?", a: ["No, steer tires need 4/32", "Yes, 2/32 is the limit"], c: 0,
    why: "Steer tires need at least 4/32 inch. Report it and get it replaced." },
  { q: "You start the engine. The air pressure builds from 85 to 100 psi in 40 seconds. Is that OK?", a: ["Yes, it is within 45 seconds", "No, it should take 5 minutes"], c: 0,
    why: "Air should build from 85 to 100 psi within 45 seconds." },
  { q: "With the engine off and brakes released, the air drops 5 psi in one minute on this tractor and trailer. Is that OK?", a: ["No, the limit is 3 psi", "Yes, under 10 is fine"], c: 0,
    why: "A combination vehicle may lose only 3 psi in one minute." },
  { q: "You walk around the truck. One brake light is out. What now?", a: ["Fix it before the trip", "Drive in daylight only"], c: 0,
    why: "All lights must work before you go." },
  { q: "You test the parking brake by gently pulling against it. The truck doesn't move. Is that right?", a: ["Yes, the parking brake is holding", "No, the truck should roll"], c: 0,
    why: "The parking brake should hold the truck in place." },
];

// --------------------------------------------------------------- places
RR_DATA.streets = ["Main Street", "Oak Street", "Maple Lane", "River Road", "Pine Avenue",
  "Elm Street", "Lakeview Drive", "Mill Road", "Church Street", "Hillcrest Drive",
  "Bridge Street", "Cedar Avenue", "Station Road", "Orchard Lane", "Park Avenue"];
RR_DATA.towns = ["Pine Ridge", "Northgate", "Silver Lake", "Brookfield", "Fort Ashby",
  "Millbrook", "Granite City", "Red Hill", "Westport", "Clearwater"];

// ------------------------------------------------------------------- jobs
// kind car: needs your own car. kind truck: needs a CDL.
// pay: dollars for a perfect drive. miles: rough length.
RR_DATA.carJobs = [
  { what: "Deliver a hot pizza", to: "a house on {street}", pay: 90, miles: 1.2 },
  { what: "Deliver three parcels", to: "the shops on {street}", pay: 130, miles: 1.8 },
  { what: "Drive a ride share passenger", to: "the train station on {street}", pay: 110, miles: 1.5 },
  { what: "Deliver groceries", to: "an apartment on {street}", pay: 100, miles: 1.4 },
  { what: "Take a lost dog home", to: "a farm out on {street}", pay: 150, miles: 2.2 },
  { what: "Rush medicine to the pharmacy", to: "{street}", pay: 170, miles: 2.0 },
];
RR_DATA.truckJobs = [
  { what: "Haul lumber", to: "the mill in {town}", pay: 900, miles: 4.0 },
  { what: "Haul fresh produce", to: "the market in {town}", pay: 1100, miles: 4.5 },
  { what: "Haul steel coils", to: "the factory in {town}", pay: 1400, miles: 5.0 },
  { what: "Haul furniture", to: "a store in {town}", pay: 850, miles: 3.5 },
  { what: "Haul gravel", to: "a road crew near {town}", pay: 1000, miles: 4.0 },
  { what: "Haul frozen food", to: "a warehouse in {town}", pay: 1250, miles: 5.0 },
];

RR_DATA.careerJobs = [
  { id: "runner", title: "Local Parcel Runner", employer: "Cedar Falls Express", pay: 160,
    about: "Sort and deliver local town parcels for $160 per shift." },
  { id: "parts", title: "Auto Parts Courier", employer: "Rosa's Auto & Tire", pay: 220,
    about: "Run auto parts between shops for $220 per shift." },
  { id: "dock", title: "Night Dock Clerk", employer: "Ray's Hauling Yard", pay: 280,
    about: "Log incoming freight trailers and invoices for $280 per shift." },
];

RR_DATA.phones = [
  { id: "flip", name: "Budget Flip Phone", price: 95, tier: 1,
    about: "Reliable flip phone for calling contacts, sending texts, and emergency roadside help." },
  { id: "smart", name: "Cedar Falls Smartphone", price: 380, tier: 2,
    about: "Accessible smartphone with calls, texts, mobile banking app, and dispatch alerts." },
  { id: "pro", name: "Flagship Pro Phone", price: 890, tier: 3,
    about: "Fast flagship phone with full mobile banking, instant rent pay, and clear speaker audio." },
];

RR_DATA.phoneContacts = [
  { id: "ray", name: "Uncle Ray", number: "555-0122",
    call: "Uncle Ray answers: 'Keep saving, rent your place, and check in any time!'",
    sms: "Uncle Ray: Freight is booming this week. Drive safe!" },
  { id: "diaz", name: "Instructor Diaz", number: "555-0136",
    call: "Instructor Diaz picks up: 'Full stops at stop signs and keep both hands steady on the wheel.'",
    sms: "Instructor Diaz: Driving school bays are open whenever you are ready." },
  { id: "landlord", name: "Landlord Miller", number: "555-0114",
    call: "Landlord Miller says: 'Keep your lease paid at $350 a month and lock up before driving.'",
    sms: "Landlord Miller: Apartment maintenance completed in building A." },
  { id: "bank", name: "Cedar Falls Bank", number: "555-0190",
    call: "Bank desk: 'Once you have both an apartment lease and a job, you can open checking and savings.'",
    sms: "Cedar Falls Bank: Remember to protect your account number and debit PIN." },
  { id: "boss", name: "Dispatch Boss", number: "555-0148",
    call: "Dispatch says: 'Your shifts are open at the Employment office whenever you need steady pay.'",
    sms: "Dispatch: Direct deposit sends shift checks straight to your checking account." },
  { id: "rosa", name: "Rosa at the Car Lot", number: "555-0165",
    call: "Rosa says: 'Come test drive the Chevy Impala, Ford Mustang GT, or Corvette Stingray!'",
    sms: "Rosa's Car Lot: Fresh inspection stickers ready on all sedans and trucks." },
];

function vehicleById(id) {
  if (id === "company") return RR_DATA.companyTruck;
  if (id === "schoolcar") return RR_DATA.schoolCar;
  if (id === "schooltruck") return RR_DATA.schoolTruck;
  return RR_DATA.vehicles.find(v => v.id === id);
}
