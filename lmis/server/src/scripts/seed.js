import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "csv-parse";
import { connectDb, disconnectDb } from "../config/db.js";
import {
  District,
  EmploymentStat,
  Occupation,
  Posting,
  TrainingCapacity,
} from "../models/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../../data");
const GENERATED_DIR = path.join(DATA_DIR, "generated");

const BATCH_SIZE = 5000;

/**
 * Streams a CSV file and invokes `onBatch(rows)` for each chunk of records.
 * Keeps memory bounded even for 100k+ row datasets.
 */
async function streamCsvInBatches(filePath, mapRow, onBatch, batchSize = BATCH_SIZE) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing CSV file: ${filePath}. Run "python data/generate.py" first.`);
  }

  const parser = fs.createReadStream(filePath).pipe(
    parse({
      columns: true,
      skip_empty_lines: true,
      trim: true,
    })
  );

  let batch = [];
  let processed = 0;

  for await (const record of parser) {
    batch.push(mapRow(record));
    if (batch.length >= batchSize) {
      await onBatch(batch);
      processed += batch.length;
      batch = [];
    }
  }

  if (batch.length > 0) {
    await onBatch(batch);
    processed += batch.length;
  }

  return processed;
}

async function upsertBatch(Model, ops) {
  await Model.bulkWrite(ops, { ordered: false });
}

async function seedOccupations() {
  await Occupation.init();
  const filePath = path.join(DATA_DIR, "occupations.csv");

  return streamCsvInBatches(
    filePath,
    (row) => ({
      updateOne: {
        filter: { nco_code: row.nco_code },
        update: {
          $set: {
            nco_code: row.nco_code,
            title: row.title,
            aliases: row.aliases
              ? row.aliases
                  .split("|")
                  .map((a) => a.trim())
                  .filter(Boolean)
              : [],
            nsqf_trade: row.nsqf_trade,
            nsqf_level: Number.parseInt(row.nsqf_level, 10),
            sector: row.sector,
          },
        },
        upsert: true,
      },
    }),
    (ops) => upsertBatch(Occupation, ops)
  );
}

async function seedDistricts() {
  await District.init();
  const filePath = path.join(DATA_DIR, "districts.csv");

  return streamCsvInBatches(
    filePath,
    (row) => ({
      updateOne: {
        filter: { district_code: row.district_code.toUpperCase() },
        update: {
          $set: {
            state: row.state,
            state_code: row.state_code.toUpperCase(),
            district_code: row.district_code.toUpperCase(),
            name: row.name,
            lat: Number.parseFloat(row.lat),
            lng: Number.parseFloat(row.lng),
          },
        },
        upsert: true,
      },
    }),
    (ops) => upsertBatch(District, ops)
  );
}

async function seedTrainingCapacity() {
  await TrainingCapacity.init();
  const filePath = path.join(GENERATED_DIR, "training_capacity.csv");

  return streamCsvInBatches(
    filePath,
    (row) => {
      const districtCode = row.district_code.toUpperCase();
      const year = Number.parseInt(row.year, 10);
      return {
        updateOne: {
          filter: {
            district_code: districtCode,
            nsqf_trade: row.nsqf_trade,
            year,
          },
          update: {
            $set: {
              district_code: districtCode,
              nsqf_trade: row.nsqf_trade,
              year,
              sanctioned_seats: Number.parseInt(row.sanctioned_seats, 10),
              enrolled: Number.parseInt(row.enrolled, 10),
              certified: Number.parseInt(row.certified, 10),
              placed: Number.parseInt(row.placed, 10),
              pass_rate: Number.parseFloat(row.pass_rate),
              placement_rate: Number.parseFloat(row.placement_rate),
            },
          },
          upsert: true,
        },
      };
    },
    (ops) => upsertBatch(TrainingCapacity, ops)
  );
}

async function seedEmploymentStats() {
  await EmploymentStat.init();
  const filePath = path.join(GENERATED_DIR, "employment_stats.csv");

  return streamCsvInBatches(
    filePath,
    (row) => {
      const districtCode = row.district_code.toUpperCase();
      return {
        updateOne: {
          filter: {
            district_code: districtCode,
            nco_code: row.nco_code,
            month: row.month,
            source: row.source,
          },
          update: {
            $set: {
              district_code: districtCode,
              nco_code: row.nco_code,
              month: row.month,
              employed: Number.parseInt(row.employed, 10),
              registered: Number.parseInt(row.registered, 10),
              source: row.source,
            },
          },
          upsert: true,
        },
      };
    },
    (ops) => upsertBatch(EmploymentStat, ops)
  );
}

async function seedPostings() {
  await Posting.init();
  const filePath = path.join(GENERATED_DIR, "postings.csv");

  return streamCsvInBatches(
    filePath,
    (row) => ({
      updateOne: {
        filter: { external_id: row.external_id },
        update: {
          $set: {
            external_id: row.external_id,
            raw_title: row.raw_title,
            description: row.description,
            nco_code: row.nco_code,
            nsqf_trade: row.nsqf_trade,
            district_code: row.district_code.toUpperCase(),
            posted_date: new Date(row.posted_date),
            source: row.source,
            confidence: Number.parseFloat(row.confidence),
          },
        },
        upsert: true,
      },
    }),
    (ops) => upsertBatch(Posting, ops)
  );
}

async function main() {
  const startedAt = Date.now();
  await connectDb();
  console.log("[seed] Connected to MongoDB.");

  const processedOccupations = await seedOccupations();
  console.log(`[seed] Upserted occupations: ${processedOccupations.toLocaleString()}`);

  const processedDistricts = await seedDistricts();
  console.log(`[seed] Upserted districts: ${processedDistricts.toLocaleString()}`);

  const processedCapacity = await seedTrainingCapacity();
  console.log(`[seed] Upserted training_capacities: ${processedCapacity.toLocaleString()}`);

  const processedEmployment = await seedEmploymentStats();
  console.log(`[seed] Upserted employment_stats: ${processedEmployment.toLocaleString()}`);

  const processedPostings = await seedPostings();
  console.log(`[seed] Upserted postings: ${processedPostings.toLocaleString()}`);

  const [occCount, distCount, capCount, empCount, postCount] = await Promise.all([
    Occupation.countDocuments(),
    District.countDocuments(),
    TrainingCapacity.countDocuments(),
    EmploymentStat.countDocuments(),
    Posting.countDocuments(),
  ]);

  const totalCount = occCount + distCount + capCount + empCount + postCount;
  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);

  console.log("\n[seed] Collection Counts:");
  console.log(`  - occupations         : ${occCount.toLocaleString()}`);
  console.log(`  - districts           : ${distCount.toLocaleString()}`);
  console.log(`  - training_capacities : ${capCount.toLocaleString()}`);
  console.log(`  - employment_stats    : ${empCount.toLocaleString()}`);
  console.log(`  - postings            : ${postCount.toLocaleString()}`);
  console.log(`  - TOTAL               : ${totalCount.toLocaleString()} (in ${elapsedSec}s)`);
}

main()
  .catch((err) => {
    console.error("[seed] Failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDb();
  });
