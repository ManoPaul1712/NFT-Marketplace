const { assert } = require("chai");
const { network, deployments, ethers } = require("hardhat");
const { developmentChains } = require("../helper-hardhat-config");

!developmentChains.includes(network.name)
  ? describe.skip
  : describe("Basic NFT Unit Tests", function () {
      let basicNft, deployer;

      beforeEach(async () => {
        const accounts = await ethers.getSigners();
        deployer = accounts[0];

        await deployments.fixture(["basicnft"]);

        const deployment = await deployments.get("BasicNft");
        basicNft = await ethers.getContractAt(
          "BasicNft",
          deployment.address,
          deployer
        );
      });

      describe("Constructor", () => {
        it("Initializes the NFT correctly", async () => {
          const name = await basicNft.name();
          const symbol = await basicNft.symbol();
          const tokenCounter = await basicNft.getTokenCounter();

          assert.equal(name, "NftImg");
          assert.equal(symbol, "Nft");
          assert.equal(tokenCounter.toString(), "0");
        });
      });

      describe("Mint NFT", () => {
        const TOKEN_URI =
          "ipfs://bafybeig37ioir76s7mg5oobetncojcm3c3hxasyd4rvid4jqhy4gkaheg4";

        beforeEach(async () => {
          const tx = await basicNft.mintNft(TOKEN_URI);
          await tx.wait(1);
        });

        it("Allows users to mint an NFT and updates token counter", async () => {
          const tokenCounter = await basicNft.getTokenCounter();
          const tokenURI = await basicNft.tokenURI(0);

          assert.equal(tokenCounter.toString(), "1");
          assert.equal(tokenURI, TOKEN_URI);
        });

        it("Shows the correct owner and balance", async () => {
          const deployerBalance = await basicNft.balanceOf(deployer.address);
          const owner = await basicNft.ownerOf(0);

          assert.equal(deployerBalance.toString(), "1");
          assert.equal(owner, deployer.address);
        });
      });
    });
