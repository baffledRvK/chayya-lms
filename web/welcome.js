// Preserve links shared before the public homepage was introduced.
if (location.hash && !["#features", "#about"].includes(location.hash)) {
  location.replace("/student" + location.hash);
}
