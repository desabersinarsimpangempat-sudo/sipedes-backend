const bcrypt = require("bcryptjs");

const users = [
  {
    username: "admin",
    password: "admin123",
  },
  {
    username: "user",
    password: "user123",
  },
  {
    username: "kepala_desa",
    password: "desa123",
  },
];

async function generateHashes() {

  for (const user of users) {

    const hash = await bcrypt.hash(
      user.password,
      10
    );

    console.log(`
USERNAME: ${user.username}
HASH: ${hash}
`);
  }
}

generateHashes();