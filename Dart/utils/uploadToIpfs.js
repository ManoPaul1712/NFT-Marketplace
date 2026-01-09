const pinataSDK = require("@pinata/sdk");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const pinata = new pinataSDK(
  process.env.PINATA_API_KEY,
  process.env.PINATA_API_SECRET
);
async function uploadToIpfsWeb(file) {
  // ⚠️ Frontend-safe demo (replace with backend for production)
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PINATA_JWT};`,
    },
    body: formData,
  });

  const data = await res.json();
  return data.IpfsHash;
}

async function uploadImage() {
  try {
    const filePath = path.join(__dirname, "../images/iroh.jpg");

    if (!fs.existsSync(filePath)) {
      throw new Error("Image file not found at: " + filePath);
    }

    const readableStream = fs.createReadStream(filePath);

    const options = {
      pinataMetadata: {
        name: "iroh.jpg",
      },
    };

    const response = await pinata.pinFileToIPFS(readableStream, options);
    console.log("✅ Image CID:", response.IpfsHash);
    return response.IpfsHash;
  } catch (error) {
    console.error("❌ Image upload failed:");
    console.error(error);
    throw error;
  }
}

async function uploadMetadata(imageCid) {
  try {
    const metadata = {
      name: "Pug NFT",
      description: "An adorable pug NFT",
      image: `ipfs://${imageCid}`,
      attributes: [{ trait_type: "Cuteness", value: 100 }],
    };

    const options = {
      pinataMetadata: {
        name: "pug-metadata.json",
      },
    };

    const response = await pinata.pinJSONToIPFS(metadata, options);
    console.log("✅ Metadata CID:", response.IpfsHash);
    return response.IpfsHash;
  } catch (error) {
    console.error("❌ Metadata upload failed:");
    console.error(error);
    throw error;
  }
}

async function main() {
  try {
    const imageCid = await uploadImage();
    await uploadMetadata(imageCid);
  } catch (error) {
    console.error("❌ IPFS upload process failed");
    process.exit(1);
  }
}

main();
