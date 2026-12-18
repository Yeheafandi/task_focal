const Item = require("../models/Item");
const { cloudinary, uploadBuffer } = require("../config/cloudinary");
const { getIO } = require("../config/socket");
const integrationService = require("../services/integrationService");

class ItemController {
    getAll = async (req, res) => {
        const items = await Item.find().sort({ createdAt: -1 });

        res.status(200).json({
            message: "Fetched All data",
            data: items
        })
    }

    getQuote = async (req, res) => {
        const quote = await integrationService.getQuote();

        if(!quote) return res.status(503).json({
            message: "Quote service is not available now"
        })

        res.status(200).json({
            message: "Fetched quote successfully",
            data: quote
        })
    }

    create = async (req, res) => {
        const { title, description } = req.body || {};

        if(!req.file) return res.status(400).json({
            message: "File is required"
        })

        if(typeof title !== "string" || !title.trim()) return res.status(400).json({
            message: "Title is required"
        })

        const [uploaded, extraData] = await Promise.all([
            uploadBuffer(req.file.buffer),
            integrationService.getQuote()
        ]);

        let item;

        try {
            item = await Item.create({
                title,
                description,
                fileUrl: uploaded.secure_url,
                publicId: uploaded.public_id,
                extraData
            });
        } catch(err) {
            await cloudinary.uploader.destroy(uploaded.public_id);
            throw err;
        }

        getIO().emit("item_created", item);

        res.status(201).json({
            message: "Item created successfully",
            data: item
        })
    }

    update = async (req, res) => {
        const id = req.params.id;
        const { title, description } = req.body || {};

        const item = await Item.findById(id);

        if(!item) return res.status(404).json({
            message: "Item Not Found"
        })

        const oldPublicId = item.publicId;

        let uploaded = null;

        if(req.file) uploaded = await uploadBuffer(req.file.buffer);

        item.title = title || item.title;
        item.description = description || item.description;

        if(uploaded) {
            item.fileUrl = uploaded.secure_url;
            item.publicId = uploaded.public_id;
        }

        try {
            await item.save();
        } catch(err) {
            if(uploaded) await cloudinary.uploader.destroy(uploaded.public_id);
            throw err;
        }

        if(uploaded) {
            try {
                await cloudinary.uploader.destroy(oldPublicId);
            } catch(err) {
                console.log("Error in deleting old file", err.message);
            }
        }

        getIO().emit("item_updated", item);

        res.status(200).json({
            message: "Item updated successfully",
            data: item
        })
    }

    remove = async (req, res) => {
        const id = req.params.id;

        const item = await Item.findById(id);

        if(!item) return res.status(404).json({
            message: "Item Not Found"
        })

        await cloudinary.uploader.destroy(item.publicId);
        await Item.findByIdAndDelete(id);

        getIO().emit("item_deleted", { id });

        res.status(200).json({
            message: "Item deleted successfully"
        })
    }
}

module.exports = new ItemController();
