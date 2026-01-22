import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

/**
 * Utility script to advance blockchain time for testing time-dependent features
 * Usage: npx hardhat run scripts/advanceTime.ts --network localhost
 */

async function main() {
  const args = process.argv.slice(2);

  // Parse time argument (in seconds)
  let seconds = 259200; // Default: 3 days

  if (args.length > 0 && args[0]) {
    const parsedSeconds = parseInt(args[0], 10);
    if (!isNaN(parsedSeconds) && parsedSeconds > 0) {
      seconds = parsedSeconds;
    }
  }

  console.log(`\nAdvancing blockchain time by ${seconds} seconds...`);

  const currentTime = await time.latest();
  console.log(`Current block timestamp: ${currentTime}`);

  await time.increase(seconds);

  const newTime = await time.latest();
  console.log(`New block timestamp: ${newTime}`);

  const difference = newTime - currentTime;
  console.log(`Time advanced: ${difference} seconds`);

  // Format the time difference
  const days = Math.floor(difference / 86400);
  const hours = Math.floor((difference % 86400) / 3600);
  const minutes = Math.floor((difference % 3600) / 60);

  console.log(`\nFormatted: ${days}d ${hours}h ${minutes}m`);

  console.log("\n✅ Time advancement successful!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error advancing time:");
    console.error(error);
    process.exit(1);
  });
