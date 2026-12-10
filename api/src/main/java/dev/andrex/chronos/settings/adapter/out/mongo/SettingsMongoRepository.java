package dev.andrex.chronos.settings.adapter.out.mongo;

import org.springframework.data.mongodb.repository.MongoRepository;

interface SettingsMongoRepository extends MongoRepository<SettingsDocument, String> {}
