// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract NftMarketplace is ReentrancyGuard {
    struct Listing {
        uint256 price;
        address seller;
    }

    mapping(address => mapping(uint256 => Listing)) private s_listings;
    mapping(address => uint256) private s_proceeds;

    event ItemListed(address indexed nft, uint256 indexed tokenId, uint256 price, address seller);
    event ItemBought(address indexed nft, uint256 indexed tokenId, uint256 price, address buyer);
    event ItemCanceled(address indexed nft, uint256 indexed tokenId);
    event ItemUpdated(address indexed nft, uint256 indexed tokenId, uint256 newPrice);
    event ProceedsWithdrawn(address indexed seller, uint256 amount);

    modifier isOwner(address nft, uint256 tokenId, address user) {
        require(IERC721(nft).ownerOf(tokenId) == user, "Not owner");
        _;
    }

    modifier isListed(address nft, uint256 tokenId) {
        require(s_listings[nft][tokenId].price > 0, "Not listed");
        _;
    }

    modifier notListed(address nft, uint256 tokenId) {
        require(s_listings[nft][tokenId].price == 0, "Already listed");
        _;
    }

    function listItem(
        address nft,
        uint256 tokenId,
        uint256 price
    )
        external
        isOwner(nft, tokenId, msg.sender)
        notListed(nft, tokenId)
    {
        require(price > 0, "Price must be > 0");

        require(
            IERC721(nft).getApproved(tokenId) == address(this) ||
            IERC721(nft).isApprovedForAll(msg.sender, address(this)),
            "Marketplace not approved"
        );

        s_listings[nft][tokenId] = Listing(price, msg.sender);
        emit ItemListed(nft, tokenId, price, msg.sender);
    }

    function buyItem(address nft, uint256 tokenId)
        external
        payable
        nonReentrant
        isListed(nft, tokenId)
    {
        Listing memory listing = s_listings[nft][tokenId];
        require(msg.value >= listing.price, "Price not met");

        delete s_listings[nft][tokenId];

        // ✅ Store proceeds instead of direct transfer
        s_proceeds[listing.seller] += msg.value;

        IERC721(nft).safeTransferFrom(listing.seller, msg.sender, tokenId);

        emit ItemBought(nft, tokenId, listing.price, msg.sender);
    }

    function cancelListing(address nft, uint256 tokenId)
        external
        isOwner(nft, tokenId, msg.sender)
        isListed(nft, tokenId)
    {
        delete s_listings[nft][tokenId];
        emit ItemCanceled(nft, tokenId);
    }

    function updateListing(
        address nft,
        uint256 tokenId,
        uint256 newPrice
    )
        external
        isOwner(nft, tokenId, msg.sender)
        isListed(nft, tokenId)
    {
        require(newPrice > 0, "Price must be > 0");
        s_listings[nft][tokenId].price = newPrice;
        emit ItemUpdated(nft, tokenId, newPrice);
    }

    // =========================
    // ✅ WITHDRAW FUNCTION
    // =========================
    function withdrawProceeds() external nonReentrant {
        uint256 proceeds = s_proceeds[msg.sender];
        require(proceeds > 0, "No proceeds");

        s_proceeds[msg.sender] = 0;

        (bool success, ) = payable(msg.sender).call{value: proceeds}("");
        require(success, "Transfer failed");

        emit ProceedsWithdrawn(msg.sender, proceeds);
    }

    // =========================
    // VIEW FUNCTIONS
    // =========================
    function getListing(address nft, uint256 tokenId)
        external
        view
        returns (Listing memory)
    {
        return s_listings[nft][tokenId];
    }

    function getProceeds(address seller) external view returns (uint256) {
        return s_proceeds[seller];
    }
}
