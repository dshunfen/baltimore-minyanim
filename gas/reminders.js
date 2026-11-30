// Scheduled reminder texts, sent through Google Voice.
//
// Google Voice can only text a phone that has texted it first: each sender gets
// its own @txt.voice.google.com address, and an email to that address goes out as
// a text. So the phone to remind registers itself by texting "remind me", and the
// address is kept in the REMINDER_ADDRESS script property, not in this file.

const REMINDER_REGISTER_COMMAND = "remind me"
const REMINDERS = [
  // hour is 0-23 in the project's time zone; the trigger fires within about
  // 15 minutes of the minute given.
  { weekDay: "WEDNESDAY", hour: 19, minute: 30, handler: "sendLearningReminder", text: "Reminder: text R' Millrod to see if he can learn" },
]

// Handles the registration text. Returns null for anything else.
// The first phone to register keeps the reminders: once an address is stored,
// later attempts are ignored, so nobody else who texts the number can redirect
// them. To move them to another phone, delete the REMINDER_ADDRESS property first.
function reminderReplies(input, msg) {
  if (input !== REMINDER_REGISTER_COMMAND || !isGoogleVoice(msg)) {
    return null;
  }
  const properties = PropertiesService.getScriptProperties();
  const registered = properties.getProperty("REMINDER_ADDRESS");
  if (registered && registered !== senderAddress(msg)) {
    return null;
  }
  properties.setProperty("REMINDER_ADDRESS", senderAddress(msg));
  return ["Reminders will be sent to this phone."];
}

function sendReminder(text) {
  const address = PropertiesService.getScriptProperties().getProperty("REMINDER_ADDRESS");
  if (!address) {
    throw new Error(`No phone registered for reminders: text "${REMINDER_REGISTER_COMMAND}" to the Google Voice number first`);
  }
  GmailApp.sendEmail(address, "", text);
}

// Each reminder needs its own named function for its trigger to call. Running one
// from the editor sends that reminder immediately, which is how to test it.
function sendLearningReminder() {
  sendReminder(REMINDERS.find(reminder => reminder.handler === "sendLearningReminder").text);
}

function installReminderTriggers() {
  REMINDERS.forEach(reminder => {
    ScriptApp.newTrigger(reminder.handler)
      .timeBased()
      .onWeekDay(ScriptApp.WeekDay[reminder.weekDay])
      .atHour(reminder.hour)
      .nearMinute(reminder.minute)
      .create();
  });
}
