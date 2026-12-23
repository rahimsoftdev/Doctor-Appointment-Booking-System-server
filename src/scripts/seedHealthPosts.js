import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Doctor from "../schemas/doctor.schema.js";
import HealthPost from "../schemas/healthPost.schema.js";

const SAMPLE_POSTS = [
  {
    title: "Monsoon Dengue Fever Warning: Early Symptoms & Home Protection",
    category: "Seasonal & Infectious",
    image:
      "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=1000&q=80",
    description:
      "With stagnant rainwater increasing during monsoon months, Aedes mosquitoes breed rapidly inside flower pots, rooftop containers, and blocked drains. High sudden fever, pain behind the eyes, severe joint ache, and skin rash should never be treated casually with random painkillers.",
    possibleDiseases: [
      "Dengue Fever",
      "Dengue Hemorrhagic Fever",
      "Chikungunya",
      "Severe Platelet Drop",
    ],
    remedies: [
      "Empty and scrub water containers, trays, and flower vases every 3 days.",
      "Sleep under mosquito nets even during daytime naps.",
      "Drink plenty of oral saline, coconut water, and clear soups to stay hydrated.",
      "Avoid aspirin or ibuprofen without a doctor's test; consult a physician for a CBC test after 48 hours of fever.",
    ],
  },
  {
    title: "Silent High Blood Pressure: Daily Habits to Protect Your Heart",
    category: "Cardiology",
    image:
      "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1000&q=80",
    description:
      "Hypertension often develops without noticeable symptoms until it strains the heart, kidneys, or blood vessels. Regular monitoring, reducing hidden sodium in packaged snacks, and staying physically active significantly lower cardiovascular risk.",
    possibleDiseases: [
      "Hypertension",
      "Coronary Artery Disease",
      "Stroke",
      "Heart Failure",
    ],
    remedies: [
      "Limit added table salt and avoid processed salty foods and pickles.",
      "Walk briskly for at least 30 minutes five days a week.",
      "Check blood pressure at home weekly and keep a log for your cardiologist.",
      "Never stop prescribed blood pressure medicines abruptly without medical advice.",
    ],
  },
  {
    title: "Managing Air Pollution & Winter Asthma Triggers Safely",
    category: "Medicine",
    image:
      "https://images.unsplash.com/photo-1584036561566-baf8f5f1b144?auto=format&fit=crop&w=1000&q=80",
    description:
      "Dry winter air combined with urban dust and vehicle smoke irritates airways and triggers sudden wheezing or persistent night cough. Children, elderly citizens, and asthma patients need proactive protection before symptoms escalate.",
    possibleDiseases: [
      "Bronchial Asthma",
      "Allergic Rhinitis",
      "Acute Bronchitis",
      "COPD Flare-ups",
    ],
    remedies: [
      "Wear a clean N95/surgical mask outdoors during dusty or smoky hours.",
      "Keep prescribed rescue inhalers accessible and verify inhaler technique.",
      "Inhale warm steam gently before bedtime and keep indoor bedding dust-free.",
      "Avoid cold drinks and sudden exposure to early morning chilly wind.",
    ],
  },
  {
    title: "Fungal Skin Infections in Humid Weather: Prevention Guide",
    category: "Dermatology",
    image:
      "https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=1000&q=80",
    description:
      "High humidity and trapped sweat create ideal conditions for fungal growth in skin folds, feet, and scalp. Using over-the-counter steroid creams often worsens ringworm by masking inflammation while spreading the fungus.",
    possibleDiseases: [
      "Tinea Corporis (Ringworm)",
      "Athlete's Foot",
      "Candidiasis",
      "Contact Dermatitis",
    ],
    remedies: [
      "Wear loose, breathable cotton clothing and dry skin folds thoroughly after showering.",
      "Never share towels, socks, combs, or bedsheets with others.",
      "Do not apply random steroid creams on itchy circular rashes.",
      "Consult a dermatologist for targeted antifungal therapy and complete the full course.",
    ],
  },
  {
    title: "Childhood Dehydration & Diarrhea: Critical Warning Signs for Parents",
    category: "Pediatrics",
    image:
      "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1000&q=80",
    description:
      "Young children lose fluids and essential electrolytes much faster than adults during viral stomach infections or summer heat. Recognizing early dehydration—such as dry tongue, sunken eyes, or fewer wet diapers—can prevent emergency hospitalization.",
    possibleDiseases: [
      "Acute Gastroenteritis",
      "Severe Dehydration",
      "Electrolyte Imbalance",
      "Rotavirus Infection",
    ],
    remedies: [
      "Start WHO-recommended Oral Rehydration Solution (ORS) in small frequent sips immediately.",
      "Continue breastfeeding or soft hygienic home foods like banana and rice gruel.",
      "Boil or filter drinking water and wash hands before preparing child meals.",
      "Seek urgent pediatric care if the child is lethargic, vomiting persistently, or has blood in stool.",
    ],
  },
  {
    title: "Migraine vs. Tension Headache: Avoiding Everyday Triggers",
    category: "Neurology",
    image:
      "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&w=1000&q=80",
    description:
      "Skipping meals, irregular sleep schedules, dehydration, and prolonged screen glare frequently provoke disabling headaches. Overusing daily painkillers can itself cause rebound headaches and stomach ulcers.",
    possibleDiseases: [
      "Chronic Migraine",
      "Tension-Type Headache",
      "Medication-Overuse Headache",
      "Cervicogenic Headache",
    ],
    remedies: [
      "Maintain consistent sleep and wake times, even on weekends.",
      "Eat balanced meals on time and drink at least 2 to 2.5 liters of water daily.",
      "Keep a headache trigger diary noting foods, stress, and screen hours.",
      "Visit a neurologist if headaches include vision changes, weakness, or sudden severe onset.",
    ],
  },
  {
    title: "Desk Posture & Lower Back Strain: Protect Your Spine Early",
    category: "Orthopedics",
    image:
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1000&q=80",
    description:
      "Sitting hunched over laptops or phones for 8+ hours puts excessive pressure on cervical and lumbar discs. Ignoring nagging neck stiffness or tingling down the leg can allow minor muscle strain to progress into disc prolapse.",
    possibleDiseases: [
      "Lumbar Disc Herniation",
      "Cervical Spondylosis",
      "Sciatica",
      "Chronic Mechanical Back Pain",
    ],
    remedies: [
      "Adjust your screen to eye level and keep lower back supported upright.",
      "Stand up, stretch, and walk for 3 minutes every 45 minutes of sitting.",
      "Strengthen core and back muscles with doctor-approved low-impact exercises.",
      "Seek orthopedic evaluation if back pain radiates to legs or causes numbness.",
    ],
  },
  {
    title: "Digital Eye Strain & Dry Eyes: Protecting Vision in the Screen Era",
    category: "Eye Care",
    image:
      "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=1000&q=80",
    description:
      "Staring at digital screens cuts our natural blink rate in half, leading to burning eyes, blurry evening vision, and headaches. Uncorrected refractive errors and poor room lighting worsen visual fatigue rapidly.",
    possibleDiseases: [
      "Computer Vision Syndrome",
      "Chronic Dry Eye Disease",
      "Allergic Conjunctivitis",
      "Refractive Eye Strain",
    ],
    remedies: [
      "Follow the 20-20-20 rule: every 20 minutes, look 20 feet away for 20 seconds.",
      "Remember to blink completely and use preservative-free lubricating drops if advised.",
      "Avoid reading screens in total darkness; match screen brightness to ambient room light.",
      "Schedule an annual dilated eye exam to detect silent vision or pressure changes.",
    ],
  },
  {
    title: "Hidden Gum Disease: Why Bleeding Gums Require Immediate Attention",
    category: "Dental",
    image:
      "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1000&q=80",
    description:
      "Bleeding while brushing is not normal—it is usually the earliest warning sign of plaque-driven gum inflammation. Untreated periodontitis damages supporting jawbone and has established links with uncontrolled diabetes and heart risks.",
    possibleDiseases: [
      "Gingivitis",
      "Periodontitis",
      "Dental Caries (Cavities)",
      "Tooth Abscess",
    ],
    remedies: [
      "Brush gently twice daily with fluoride toothpaste using a soft-bristled brush.",
      "Clean between teeth once daily with dental floss or interdental brushes.",
      "Cut back on sugary snacks, sticky sweets, and frequent carbonated beverages.",
      "Visit a dentist every 6 months for professional scaling and early cavity checks.",
    ],
  },
  {
    title: "Early Prediabetes Alert: Reversing Blood Sugar Rise Through Diet",
    category: "Nutrition & Lifestyle",
    image:
      "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1000&q=80",
    description:
      "Refined white rice overload, sugary tea, late-night dinners, and sedentary routines push millions into prediabetes without obvious warning signs. Acting early through balanced portions and post-meal walks can restore healthy glucose levels.",
    possibleDiseases: [
      "Type 2 Diabetes Mellitus",
      "Prediabetes & Insulin Resistance",
      "Fatty Liver Disease",
      "Metabolic Syndrome",
    ],
    remedies: [
      "Fill half your plate with non-starchy vegetables and moderate complex carbs.",
      "Eliminate sugar-sweetened drinks and limit deep-fried bakery snacks.",
      "Take a 15-minute light walk after lunch and dinner to blunt glucose spikes.",
      "Get fasting blood sugar and HbA1c tested annually, especially with family history.",
    ],
  },
];

async function seedHealthPosts() {
  await connectDB();

  const doctors = await Doctor.find({}).sort({ createdAt: 1 }).lean();
  if (doctors.length === 0) {
    throw new Error(
      "No doctors found in MongoDB. Seed or approve at least 1 doctor before seeding health posts."
    );
  }

  let insertedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < SAMPLE_POSTS.length; i += 1) {
    const item = SAMPLE_POSTS[i];
    const existing = await HealthPost.findOne({ title: item.title }).lean();
    if (existing) {
      skippedCount += 1;
      continue;
    }

    // Prefer a matching specialist doctor when available, otherwise round-robin
    const matchingDoctor =
      doctors.find(
        (doc) =>
          doc.specialization?.toLowerCase() === item.category.toLowerCase()
      ) || doctors[i % doctors.length];

    await HealthPost.create({
      doctorId: matchingDoctor._id,
      doctorUserId: matchingDoctor.userId,
      doctorName: matchingDoctor.name,
      doctorSpecialization: matchingDoctor.specialization || "",
      doctorImage: matchingDoctor.image || "",
      title: item.title,
      image: item.image,
      category: item.category,
      description: item.description,
      possibleDiseases: item.possibleDiseases,
      remedies: item.remedies,
      status: "approved",
      rejectionMessage: "",
    });

    insertedCount += 1;
  }

  const totalCount = await HealthPost.countDocuments({});
  console.log(
    `Health posts seed complete: inserted=${insertedCount}, skipped=${skippedCount}, total=${totalCount}`
  );
}

try {
  await seedHealthPosts();
} catch (error) {
  console.error("Failed to seed health posts:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
