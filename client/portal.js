const sampleRoles = ["student", "lecturer", "canteen"];

export function practiceEmail(portal) {
  const role = sampleRoles.includes(portal) ? portal : "student";
  return role + "@example.invalid";
}

export function signInFields(practice) {
  const code =
    '<label>Campus access code<input id="campusPass" type="password" required maxlength="64" autocomplete="off" placeholder="Enter the shared code"></label>';
  const status = '<p role="status" aria-live="polite"></p>';
  if (practice)
    return (
      '<p class="notice">Practice campus on this PC. Each role has a separate test account. Use your practice password here. Keep your Gmail password private.</p>' +
      '<form autocomplete="off"><label>Practice email<input type="email" name="email" readonly autocomplete="off"></label>' +
      code +
      '<label>Practice password<input type="password" name="password" autocomplete="off" required></label>' +
      status +
      '<button class="primary wide">Sign in to practice</button></form>' +
      "<small>Open each role in a separate browser or tab. Test records stay on this PC.</small>"
    );
  return (
    code +
    '<button id="googleLogin" class="soft wide"><img src="/mark.svg" width="21" alt="">Continue with Google</button><div class="divider">or use email</div><form>' +
    '<label>Email<input required type="email" autocomplete="email" name="email"></label><label>Password<input required type="password" name="password" autocomplete="current-password"></label>' +
    status +
    '<button class="primary wide">Sign in</button></form><button id="reset" class="link wide">Set or reset password</button><p class="notice">Request access after signing in. The Chayya LMS owner approves each school and user.</p>' +
    '<small>Schools need an active subscription and owner approval. <a href="/privacy.html">Privacy and data</a></small>'
  );
}
