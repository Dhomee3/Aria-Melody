const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const Guild = require("../../schemas/guild");
const { logger } = require("../../utils/logger");
const config = require("../../config");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("playlock")
        .setDescription("Toggle whether /play is restricted to developers only or open to everyone.")
        .setDMPermission(false)
        .addStringOption(option =>
            option
                .setName("mode")
                .setDescription("Choose lock or unlock")
                .setRequired(false)
                .addChoices(
                    { name: "Lock (Developers Only)", value: "lock" },
                    { name: "Unlock (Everyone)", value: "unlock" }
                )
        ),

    run: async ({ interaction }) => {
        const embed = new EmbedBuilder().setColor(config.clientOptions.embedColor);

        const devIds = (config.clientOptions.devId || []).map(id => id.trim()).filter(Boolean);
        if (!devIds.includes(interaction.user.id)) {
            return interaction.reply({
                embeds: [embed.setDescription("`❌` | This command is restricted to bot developers only.")],
                ephemeral: true
            });
        }

        try {
            let guildDoc = await Guild.findOne({ guildId: interaction.guildId });
            if (!guildDoc) {
                guildDoc = await Guild.create({ guildId: interaction.guildId, playDevOnly: false });
            }

            const mode = interaction.options.getString("mode");
            if (mode === "lock") {
                guildDoc.playDevOnly = true;
            } else if (mode === "unlock") {
                guildDoc.playDevOnly = false;
            } else {
                guildDoc.playDevOnly = !guildDoc.playDevOnly;
            }

            await guildDoc.save();

            const statusText = guildDoc.playDevOnly
                ? "`🔒` | `/play` is now **locked** (Developers only)."
                : "`🔓` | `/play` is now **unlocked** (Everyone can use it).";

            return interaction.reply({
                embeds: [embed.setDescription(statusText)],
                ephemeral: true
            });
        } catch (err) {
            logger(err, "error");
            return interaction.reply({
                embeds: [embed.setDescription(`\`❌\` | An error occurred: ${err.message}`)],
                ephemeral: true
            });
        }
    },

    options: {
        devOnly: true,
    }
};
