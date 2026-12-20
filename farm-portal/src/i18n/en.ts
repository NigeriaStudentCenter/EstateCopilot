// English interface text. Other languages: i18n/<lang>.json with the same keys under "ui" (see index.tsx).
// {name} style placeholders are filled in by t(). Keep the keys stable: the translations are matched by key.
export const en = {
  'app.name': 'Poultry Care',
  'app.tagline': 'Check your birds with a photo. Find a vet. Order feed.',
  'nav.home': 'Home', 'nav.check': 'Check', 'nav.vets': 'Vets', 'nav.supplies': 'Supplies', 'nav.more': 'More',
  'common.loading': 'Loading…', 'common.error': 'Something went wrong. Check your network and try again.', 'common.save': 'Save', 'common.cancel': 'Cancel', 'common.back': 'Back',
  'common.yes': 'Yes', 'common.no': 'No', 'common.unsure': 'Not sure', 'common.call': 'Call', 'common.whatsapp': 'WhatsApp', 'common.retry': 'Try again', 'common.optional': 'optional', 'common.close': 'Close',
  'common.birds': 'birds', 'common.weeksOld': '{n} weeks old', 'common.remove': 'Remove', 'common.edit': 'Edit', 'common.view': 'Open', 'common.select': 'Select…', 'common.saved': 'Saved',
  'disclaimer': 'Poultry Care gives guidance, not a diagnosis. A photo and a list of signs cannot confirm a disease. Only a veterinary doctor can do that. If many birds are sick or dying, call a vet now.',

  'login.title': 'Sign in to Poultry Care', 'login.phone': 'Phone number', 'login.phoneHint': 'Enter your number and we will send a code on WhatsApp.', 'login.sendCode': 'Send code', 'login.sending': 'Sending…',
  'login.code': '6-digit code', 'login.codeSent': 'Sent to {phone} on WhatsApp', 'login.yourCode': 'Your code: {code}', 'login.change': 'Change number', 'login.newHere': 'New here. A few details to set up your account.',
  'login.name': 'Your name', 'login.namePh': 'e.g. Musa Ibrahim', 'login.state': 'State', 'login.lga': 'Local government area', 'login.language': 'Language', 'login.create': 'Create my account', 'login.continue': 'Continue', 'login.checking': 'Checking…',
  'login.vet': 'Are you a veterinary doctor? Register here', 'login.closed': 'Poultry Care is being tested with a small group and will open soon.',

  'home.hello': 'Hello, {name}', 'home.check': 'Check my birds', 'home.checkSub': 'Take a photo and tick the signs you see', 'home.emergency': 'Many birds dying? Do not wait.', 'home.emergencySub': 'Call a vet now.',
  'home.stopLast': 'Your last check said STOP. Follow the steps and call a vet.', 'home.openLast': 'Open it', 'home.flocks': 'My flocks', 'home.noFlocks': 'Add your flocks so checks know the type and age of your birds.', 'home.addFlock': 'Add a flock',
  'home.vets': 'Vets near me', 'home.supplies': 'Feed and supplies', 'home.guide': 'Care guide', 'home.history': 'Past checks', 'home.recent': 'Recent checks', 'home.noChecks': 'No checks yet.',

  'flock.title': 'My flocks', 'flock.add': 'Add a flock', 'flock.edit': 'Edit flock', 'flock.name': 'Flock name', 'flock.namePh': 'e.g. House 1 layers', 'flock.kind': 'Kind of birds', 'flock.birds': 'Number of birds', 'flock.hatched': 'Date hatched or bought', 'flock.house': 'How they are kept',
  'flock.archive': 'Remove this flock', 'flock.empty': 'No flocks yet.', 'flock.confirmArchive': 'Remove this flock from your list? Past checks stay.', 'flock.none': 'No flock',

  'check.title': 'Check my birds', 'check.emergency': 'If many birds are dying or you see a swollen head, blue comb or bleeding legs, call a vet first.', 'check.flock': 'Which flock?', 'check.noFlock': 'Not in my list', 'check.kind': 'Kind of birds', 'check.birds': 'How many birds?', 'check.age': 'Age in weeks',
  'check.photos': 'Photos', 'check.photosHint': 'Up to {n}. Good light helps. Take a bird, close up of the droppings, and the whole flock.', 'check.addPhoto': 'Add a photo', 'check.signs': 'Tick every sign you see', 'check.sick': 'How many birds are sick?', 'check.dead': 'How many died in the last 24 hours?',
  'check.vaccinated': 'Were the birds vaccinated?', 'check.note': 'Anything else?', 'check.notePh': 'e.g. started 2 days ago, new feed last week', 'check.run': 'Check now', 'check.running': 'Checking your birds…', 'check.runningHint': 'This takes about half a minute.', 'check.need': 'Add a photo or tick at least one sign.',
  'check.limit': 'You have used all your checks for today. If birds are dying, call a vet now.',

  'result.title': 'Result', 'result.stop': 'STOP. Do not treat this yourself.', 'result.caution': 'Take care', 'result.normal': 'What we found', 'result.urgent': 'Urgent', 'result.soon': 'Soon', 'result.routine': 'Not urgent',
  'result.conf.LOW': 'Low confidence', 'result.conf.MEDIUM': 'Medium confidence', 'result.conf.HIGH': 'High confidence', 'result.confNote': 'A photo cannot confirm a disease.', 'result.vetNow': 'Call a vet today.', 'result.reasons': 'Why this is an emergency',
  'result.causes': 'What it could be', 'result.doNow': 'What to do now', 'result.treatments': 'Medicines a vet may use', 'result.askVet': 'Ask the vet', 'result.supplies': 'Things you may need to buy', 'result.biosecurity': 'Keep it from spreading', 'result.photos': 'Please add these photos', 'result.notes': 'Please remember',
  'result.callVet': 'Find a vet', 'result.report': 'Report it', 'result.reportHint': 'Tell your state veterinary office.', 'result.orderSupplies': 'Ask suppliers for these', 'result.likely.LIKELY': 'Likely', 'result.likely.POSSIBLE': 'Possible', 'result.likely.LESS_LIKELY': 'Less likely',
  'result.tellApart': 'How to tell', 'result.signsSeen': 'Signs we saw', 'result.again': 'Check again', 'result.noMore': 'Nothing more to add right now.', 'result.moreInfo': 'We need more information', 'result.notPoultry': 'This does not look like poultry. Take a photo of a bird, its droppings, eggs or the house.',
  'result.when': 'Checked {when}',
  'trig.HEAVY_DEATHS': '{dead} birds died in the last 24 hours{ofFlock}.', 'trig.HEAVY_DEATHS.of': ' out of {birds}', 'trig.SUDDEN_DEATHS': 'Several birds were found dead with no earlier signs.', 'trig.NERVOUS_AND_BREATHING': 'Nervous signs together with breathing problems or green droppings.',

  'treat.infoOnly': 'Information, not a prescription. Ask a vet before you use any medicine.', 'treat.for': 'For', 'treat.how': 'How much', 'treat.days': 'For how long', 'treat.wait': 'Waiting time before selling or eating', 'treat.restricted': 'Strong medicine. Vets only.',
  'treat.withheld.LAYING': 'Not for hens that lay eggs for sale. Ask the vet for another choice.', 'treat.withheld.NOT_REVIEWED': 'Ask the vet for the dose.', 'treat.viral': 'No medicine kills a virus. Prevention is what works.',

  'history.title': 'Past checks', 'history.empty': 'No checks yet. Your results will be kept here.',

  'vets.title': 'Vets near me', 'vets.state': 'State', 'vets.lga': 'Area', 'vets.emergency': 'Takes emergency calls', 'vets.verified': 'Licence checked', 'vets.services': 'Services', 'vets.empty': 'No checked vets in this state yet.',
  'vets.emptyHelp': 'Ask at your nearest veterinary clinic or the state veterinary office.', 'vets.offices': 'State veterinary office', 'vets.officesHint': 'Report bird flu, Newcastle disease or many sudden deaths here.', 'vets.noOffice': 'We do not have a checked office for this state yet. Ask any vet or your local government agriculture office.',
  'vets.signup': 'Are you a veterinary doctor? Join the list', 'vets.same': 'In your area', 'vets.other': 'Elsewhere in {state}', 'vets.licence': 'VCN licence',
  'svc.POULTRY': 'Poultry', 'svc.LIVESTOCK': 'Livestock', 'svc.PETS': 'Pets', 'svc.LAB': 'Laboratory', 'svc.FARM_VISITS': 'Farm visits',

  'vs.title': 'Veterinary doctors: join Poultry Care', 'vs.intro': 'Farmers near you can find and call you. We check your Veterinary Council of Nigeria (VCN) licence before your name is shown.', 'vs.phone': 'Phone number', 'vs.send': 'Send code', 'vs.code': '6-digit code',
  'vs.name': 'Your full name', 'vs.clinic': 'Clinic or practice name', 'vs.licence': 'VCN licence number', 'vs.licenceHint': 'We check this before you are shown to farmers.', 'vs.state': 'State', 'vs.lga': 'Local government area', 'vs.town': 'Town', 'vs.address': 'Address',
  'vs.whatsapp': 'WhatsApp number (if different)', 'vs.services': 'What you do', 'vs.emergency': 'I take emergency calls', 'vs.submit': 'Submit for checking', 'vs.doneTitle': 'Thank you', 'vs.closed': 'Vet sign-up is not open right now.',

  'sup.title': 'Feed and supplies', 'sup.intro': 'Choose what you need. Nearby suppliers send you prices. Medicines and vaccines are not sold here: get them from your vet or a registered veterinary pharmacy.', 'sup.search': 'Search the list', 'sup.qty': 'How many', 'sup.add': 'Add',
  'sup.yourList': 'Your list', 'sup.empty': 'Nothing added yet.', 'sup.note': 'Note for the supplier (optional)', 'sup.send': 'Ask suppliers for prices', 'sup.sending': 'Sending…', 'sup.sentTitle': 'Request sent', 'sup.alerted': '{n} suppliers near you were told.', 'sup.sentDesk': 'You can also send it on WhatsApp.',
  'sup.whatsapp': 'Send on WhatsApp', 'sup.mine': 'My requests', 'sup.quotes': 'Prices from suppliers', 'sup.noQuotes': 'No prices yet. Suppliers usually reply within a few hours. Check again later.', 'sup.total': 'Total', 'sup.delivery': 'Delivery', 'sup.eta': 'About {n} min', 'sup.partial': 'Some items not available',
  'sup.callSupplier': 'Call supplier', 'sup.refresh': 'Refresh', 'sup.payNote': 'Call the supplier to agree and pay. Pay only when you have seen the goods or a receipt.', 'sup.tipsTitle': 'Buying feed: what to check', 'sup.t1': 'Buy feed made for the age and kind of your birds (starter, grower, finisher, layer).', 'sup.t2': 'Check the bag: the maker, the batch number, the date and the NAFDAC number if there is one.',
  'sup.t3': 'Do not buy bags that are wet, smell musty or have lumps. Mouldy feed makes birds sick.', 'sup.t4': 'Store bags on a pallet off the floor, away from the wall, and use the oldest first.', 'sup.t5': 'Ask the dealer for a receipt with the date and the batch number.', 'sup.from': 'Request #{n}',

  'guide.title': 'Care guide', 'guide.note': 'Rough guides. Your feed company and your vet give the exact numbers for your birds.',
  'guide.feed': 'How much feed', 'guide.feedBody': 'Broilers eat about 25 g a day in week 1, 60 g in week 2, 105 g in week 3, 150 g in week 4, 190 g in week 5 and 220 g in week 6. Layers eat about 110 to 120 g a day when laying. Growing pullets eat about 12 g a day in week 1, 45 g in week 8 and 85 g in week 18.',
  'guide.water': 'Water', 'guide.waterBody': 'Birds drink about twice as much water as feed by weight, and more in hot weather. Clean drinkers every day. If a bird stops drinking, something is wrong.',
  'guide.brood': 'Warmth for chicks', 'guide.broodBody': 'Chicks need 32 to 35 °C in week 1. Lower it by about 3 °C each week until the house is 21 to 24 °C. If chicks crowd under the heat, they are cold. If they run to the walls and pant, they are too hot.',
  'guide.space': 'Space', 'guide.spaceBody': 'On deep litter, keep about 10 broilers or 5 layers in each square metre. Crowding causes sickness and pecking.',
  'guide.litter': 'Litter', 'guide.litterBody': 'Keep litter dry. Wet litter causes coccidiosis and ammonia. Remove wet patches every day and add dry litter.',
  'guide.bio': 'Keep disease out', 'guide.bioBody': 'Wash hands and change boots before you enter the house. Use a footbath at the door. Keep wild birds, rats, dogs and visitors out. Do not share crates with other farms. Keep new birds apart for two weeks.',
  'guide.vacc': 'Vaccination (reference only)', 'guide.vaccBody': 'A common plan: Marek vaccine at the hatchery on day 1 (layers); Newcastle (and bronchitis) in the first week; Gumboro at about 10 to 14 days and again at 21 days; Newcastle booster at 3 to 4 weeks, then every 2 to 3 months for layers; fowl pox at 6 to 10 weeks for layers and local chickens. Local disease pressure and the product differ, so ask your vet to set your plan.',
  'guide.records': 'Write things down', 'guide.recordsBody': 'Each day note the number of birds, deaths, feed used and eggs. A rise in deaths or a fall in eggs is often the first warning.',
  'guide.callVet': 'Call a vet when', 'guide.callVetBody': 'More than 2 in every 100 birds die in a day. Birds are gasping, have a swollen head or blue comb, or cannot stand. Droppings have blood. Egg numbers fall suddenly. You are not sure.',

  'more.title': 'More', 'more.account': 'My account', 'more.language': 'Language', 'more.state': 'State', 'more.lga': 'Local government area', 'more.name': 'Name', 'more.phone': 'Phone', 'more.signOut': 'Sign out', 'more.install': 'Install this app: tap Share, then Add to Home Screen.',
  'more.about': 'About', 'more.aboutBody': 'Poultry Care is a guide for farmers. It is not a vet and it does not replace one. Medicine names and doses shown in results are information for you to discuss with a vet. They are not a prescription.',
  'lang.en': 'English', 'lang.ha': 'Hausa', 'lang.yo': 'Yorùbá', 'lang.ig': 'Igbo', 'lang.pcm': 'Pidgin',
  'kind.BROILER': 'Broilers (meat)', 'kind.LAYER': 'Layers (eggs)', 'kind.LOCAL': 'Local / backyard chickens', 'kind.TURKEY': 'Turkeys', 'kind.DUCK': 'Ducks', 'kind.OTHER': 'Other birds',
  'house.DEEP_LITTER': 'Deep litter house', 'house.CAGE': 'Battery cages', 'house.SEMI': 'House with a run', 'house.FREE_RANGE': 'Free range',

  'staff.title': 'Staff: vet checks', 'staff.key': 'Staff key', 'staff.open': 'Open', 'staff.pending': 'Waiting for checking', 'staff.all': 'All vets', 'staff.approve': 'Licence checked: show to farmers', 'staff.reject': 'Reject', 'staff.suspend': 'Suspend', 'staff.note': 'Staff note',
  'staff.offices': 'State veterinary offices', 'staff.addOffice': 'Save office', 'staff.officeHint': 'Enter only what you have confirmed by calling or from an official letter or site. Tick verified when you have.', 'staff.verified': 'Verified',
} as const;
export type Key = keyof typeof en;
