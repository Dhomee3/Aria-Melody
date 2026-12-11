const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const Guild = require("../../schemas/guild");
const { logger } = require("../../utils/logger");
const config = require("../../config");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("stop")
        .setDescription("Stop the current track and destroy the player")
        .setDMPermission(false),

    run: async ({ interaction, client }) => {
        const embed = new EmbedBuilder().setColor(config.clientOptions.embedColor);

        const guildDoc = await Guild.findOne({ guildId: interaction.guildId });
        if (guildDoc?.playDevOnly) {
            const devIds = (config.clientOptions.devId || []).map(id => id.trim()).filter(Boolean);
            if (!devIds.includes(interaction.user.id)) {
                return interaction.reply({
                    embeds: [embed.setDescription("`🔒` | This command is currently locked to bot developers only.")],
                    ephemeral: true
                });
            }
        }

        try {
            const player = client.riffy.players.get(interaction.guildId);

            if (!player) {
                return interaction.reply({
                    embeds: [embed.setDescription("`❌` | No player found in this server.")],
                    ephemeral: true
                });
            }

            player.stop();
            player.destroy();
            return interaction.reply({ embeds: [embed.setDescription("`⏹️` Player has been stopped and destroyed.")] });

        } catch (err) {
            logger(err, "error");
            return interaction.reply({
                embeds: [embed.setDescription(`\`❌\` | An error occurred: ${err.message}`)],
                ephemeral: true
            });
        }
    },
    options: {
        inVoice: true,
        sameVoice: true,
    }
};
