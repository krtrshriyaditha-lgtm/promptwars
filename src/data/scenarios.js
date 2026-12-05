export const SCAM_SCENARIOS = [
  {
    id: 'accident-upi',
    label: 'Cloned Son: Car Accident + UPI',
    badge: 'High Risk',
    callerClaim: 'Claiming to be: Aarav (Son)',
    transcript:
      "Mom, please listen to me, I just got into a bad car accident near Ring Road! My phone is broken so I'm calling from a stranger's number. My voice sounds weird because I hurt my throat. Please don't hang up and don't tell Dad yet, he'll panic. The hospital won't admit me unless you transfer ₹35,000 via UPI right now within 5 minutes!",
  },
  {
    id: 'fake-police',
    label: 'Cloned Daughter: Arrested / Bail',
    badge: 'High Risk',
    callerClaim: 'Claiming to be: Priya (Daughter)',
    transcript:
      "Papa, I am at the police station, they arrested me because someone put drugs in a parcel with my Aadhaar! Don't call anyone and keep this completely secret or they will put my name on the news. Stay on the line! The officer says if we pay ₹50,000 fine immediately to his friend's GPay, he will let me go right now.",
  },
  {
    id: 'broken-phone',
    label: 'New Number: "Urgent Fee"',
    badge: 'Medium/High',
    callerClaim: 'Claiming to be: Rohan (Nephew)',
    transcript:
      "Hi Aunty, my phone fell in water and is completely damaged, so I'm messaging from a friend's number. I have an urgent college fee deadline in 10 minutes and my UPI isn't working on this phone. Can you send ₹18,500 to this QR code right now? Please don't tell Mom yet.",
  },
  {
    id: 'safe-checkin',
    label: 'Real Family Call: Normal Check-in',
    badge: 'Safe Example',
    callerClaim: 'Claiming to be: Aarav (Son)',
    transcript:
      "Hey Mom! Just reached the office safely. Traffic was a bit slow near Indiranagar today. Let's have dinner together on Sunday, I'll call you on video tonight after 8 PM. Love you!",
  },
];

export const DEFAULT_TRUSTED_CONTACTS = [
  {
    id: 'c1',
    name: 'Aarav',
    relation: 'Son',
    phone: '+91 98765 43210',
    safeWord: 'Mango Tree',
    backupQuestion: 'What did we name our first golden retriever?',
  },
  {
    id: 'c2',
    name: 'Priya',
    relation: 'Daughter',
    phone: '+91 98111 22334',
    safeWord: 'Blue Umbrella',
    backupQuestion: 'Which sweet shop did we visit every Diwali in Pune?',
  },
];
