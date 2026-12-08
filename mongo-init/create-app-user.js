const appDatabase = db.getSiblingDB(process.env.MONGO_DATABASE);

appDatabase.createUser({
  user: process.env.MONGO_USER,
  pwd: process.env.MONGO_PASSWORD,
  roles: [{ role: 'readWrite', db: process.env.MONGO_DATABASE }],
});
