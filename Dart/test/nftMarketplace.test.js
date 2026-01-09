const { assert, expect } = require("chai");
const { deployments, ethers } = require("hardhat");

describe("NftMarketplace", function () {
  let marketplace, nft, deployer, user;

  beforeEach(async () => {
    [deployer, user] = await ethers.getSigners();

    await deployments.fixture(["basicnft", "marketplace"]);

    const nftDeployment = await deployments.get("BasicNft");
    nft = await ethers.getContractAt(
      "BasicNft",
      nftDeployment.address,
      deployer
    );

    const marketDeployment = await deployments.get("NftMarketplace");
    marketplace = await ethers.getContractAt(
      "NftMarketplace",
      marketDeployment.address,
      deployer
    );

    // Mint NFT
    await nft.mintNft("ipfs://test");

    // ✅ IMPORTANT: approve marketplace
    await nft.setApprovalForAll(marketplace.address, true);
  });

  it("allows listing an NFT", async () => {
    await marketplace.listItem(nft.address, 0, ethers.utils.parseEther("1"));

    const listing = await marketplace.getListing(nft.address, 0);
    assert.equal(
      listing.price.toString(),
      ethers.utils.parseEther("1").toString()
    );
  });

  it("allows buying an NFT", async () => {
    await marketplace.listItem(nft.address, 0, ethers.utils.parseEther("1"));

    await marketplace.connect(user).buyItem(nft.address, 0, {
      value: ethers.utils.parseEther("1"),
    });

    const owner = await nft.ownerOf(0);
    assert.equal(owner, user.address);
  });

  it("allows updating price", async () => {
    await marketplace.listItem(nft.address, 0, ethers.utils.parseEther("1"));

    await marketplace.updateListing(
      nft.address,
      0,
      ethers.utils.parseEther("2")
    );

    const listing = await marketplace.getListing(nft.address, 0);
    assert.equal(
      listing.price.toString(),
      ethers.utils.parseEther("2").toString()
    );
  });
  it("allows seller to withdraw proceeds", async () => {
    await marketplace.listItem(nft.address, 0, ethers.utils.parseEther("1"));

    await marketplace
      .connect(user)
      .buyItem(nft.address, 0, { value: ethers.utils.parseEther("1") });

    const proceeds = await marketplace.getProceeds(deployer.address);
    assert.equal(proceeds.toString(), ethers.utils.parseEther("1").toString());

    const tx = await marketplace.withdrawProceeds();
    await tx.wait(1);

    const finalProceeds = await marketplace.getProceeds(deployer.address);
    assert.equal(finalProceeds.toString(), "0");
  });
});
