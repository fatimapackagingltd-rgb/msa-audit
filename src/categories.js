// Table #1 from FORM FPL/HSE/3.3/RF (Walk the Talk / MSA form)
export const OBSERVATION_CATEGORIES = [
  { name: "PPE'S", items: ['Eyes and face', 'Ears', 'Head', 'Hands/Arms', 'Feet/Leg', 'Respiratory'] },
  { name: 'Positions of People', items: ['Electric Current', 'Struck by', 'Caught B/W', 'Falling', 'Temp. Exp', 'Striking Against', 'Inhaling', 'Absorbing', 'Swallowing'] },
  { name: 'Reactions of People', items: ["Adjusting PPE's", 'Hiding', 'Dodging', 'Changing Tools', 'Changing Positions', 'Rearranging job', 'Attaching Ground', 'Stop Activity'] },
  { name: 'Tools / Equipment', items: ['Not right for the Job', 'Seat Belts Used', 'Cocks/Restraints Improperly Used', 'Used Incorrectly', 'Barricade / Warning Lights', 'Unsafe Condition', 'Not Certified'] },
  { name: 'Procedures', items: ['PTW Noncompliance', 'Inadequate', 'Not Established', 'Not Maintained', 'Fire Prevention inadequate', 'Gas Test if Required Satisfactory', 'Knowledge / No Knowledge', 'Fire Protection'] },
  { name: 'Housekeeping', items: ['Obstruction in Passage Ways', 'Unorganized tools/Material', 'Untidy Work Place', 'Obstructions by Stairs / Platforms', 'Gaps in the Passage Ways / channels', 'Potential ignition Source / Fire', 'Spills', 'Obstruction to Safety Equipment', 'Waste not Managed', 'Health Hazard'] },
];

export const EMPLOYEE_TYPES = ['FPL', 'FPL Contractor'];
export const FEEDBACK = ['Good', 'Satisfactory', 'Poor'];
export const OBSERVATION_TYPES = ['Good Observation', 'Unsafe Act', 'Unsafe Condition'];
export const INJURY_CLASSES = ['Fatality Observation', 'Serious Injury', 'Minor Injury', 'N/A'];
export const YES_NO_NA = ['Yes', 'No', 'N/A'];
export const YES_NO = ['Yes', 'No'];