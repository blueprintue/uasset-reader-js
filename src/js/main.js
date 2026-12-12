/* global BigInt, DataView, EPackageFileTag, EUnrealEngineObjectUE4Version, EUnrealEngineObjectUE5Version, GatherableTextData, SourceSiteContexts, Uasset, Uint8Array */
/**
 * Main public entry point.
 *
 * @class ReaderUasset
 */
function ReaderUasset() {
    this.currentIdx = 0;
    this.bytes = [];

    /** @type {Uasset} */
    this.uasset = {
        hexView              : [],
        header               : {},
        names                : [],
        gatherableTextData   : [],
        imports              : {},
        exports              : [],
        depends              : {},
        softPackageReferences: {},
        searchableNames      : {},
        thumbnails           : {Index: [], Thumbnails: []},
        assetRegistryData    : {},
        preloadDependency    : {},
        bulkDataStart        : {}
    };
}

// region helpers
/**
 * Read 2 bytes, save in hex view and return value as uint16 en littleEndian.
 *
 * @function ReaderUasset#uint16
 * @param {string} key - name of what we read
 * @returns {number}
 * @private
 */
ReaderUasset.prototype.uint16 = function uint16(key) {
    /** @type {number} */
    var val;
    /** @type {number[]} */
    var bytes = this.readCountBytes(2);

    val = new DataView(new Uint8Array(bytes).buffer).getUint16(0, this.useLittleEndian);

    this.addHexView(key, "uint16", val, this.currentIdx - 2, this.currentIdx - 1);

    return val;
};

/**
 * Read 4 bytes, save in hex view and return value as int32 en littleEndian.
 *
 * @function ReaderUasset#int32
 * @param {string} key - name of what we read
 * @returns {number}
 * @private
 */
ReaderUasset.prototype.int32 = function int32(key) {
    /** @type {number} */
    var val;
    /** @type {number[]} */
    var bytes = this.readCountBytes(4);

    val = new DataView(new Uint8Array(bytes).buffer).getInt32(0, this.useLittleEndian);

    this.addHexView(key, "int32", val, this.currentIdx - 4, this.currentIdx - 1);

    return val;
};

/**
 * Read 4 bytes, save in hex view and return value as uint32 en littleEndian.
 *
 * @function ReaderUasset#uint32
 * @param {string} key - name of what we read
 * @returns {number}
 * @private
 */
ReaderUasset.prototype.uint32 = function uint32(key) {
    /** @type {number} */
    var val;
    /** @type {number[]} */
    var bytes = this.readCountBytes(4);

    val = new DataView(new Uint8Array(bytes).buffer).getUint32(0, this.useLittleEndian);

    this.addHexView(key, "uint32", val, this.currentIdx - 4, this.currentIdx - 1);

    return val;
};

/**
 * Read 8 bytes, save in hex view and return value as int64 en littleEndian.
 *
 * @function ReaderUasset#int64
 * @param {string} key - name of what we read
 * @returns {number}
 * @private
 */
ReaderUasset.prototype.int64 = function int64(key) {
    /** @type {bigint} */
    var val;
    /** @type {number[]} */
    var bytes = this.readCountBytes(8);

    val = new DataView(new Uint8Array(bytes).buffer).getBigInt64(0, this.useLittleEndian);

    this.addHexView(key, "int64", val, this.currentIdx - 8, this.currentIdx - 1);

    return val;
};

/**
 * Read 8 bytes, save in hex view and return value as uint64 en littleEndian.
 *
 * @function ReaderUasset#uint64
 * @param {string} key - name of what we read
 * @returns {number}
 * @private
 */
ReaderUasset.prototype.uint64 = function uint64(key) {
    /** @type {bigint} */
    var val;
    /** @type {number[]} */
    var bytes = this.readCountBytes(8);

    val = new DataView(new Uint8Array(bytes).buffer).getBigUint64(0, this.useLittleEndian);

    this.addHexView(key, "uint64", val, this.currentIdx - 8, this.currentIdx - 1);

    return val;
};

/**
 * Read 16 bytes, save in hex view and return value as string.
 *
 * @function ReaderUasset#fguidSlot
 * @param {string} key - name of what we read
 * @returns {string}
 * @private
 */
ReaderUasset.prototype.fguidSlot = function fguidSlot(key) {
    /** @type {string} */
    var val;
    /** @type {string} */
    var str1 = "";
    /** @type {string} */
    var str2 = "";
    /** @type {string} */
    var str3 = "";
    /** @type {string} */
    var str4 = "";
    /** @type {number} */
    var idx = 3;
    /** @type {number[]} */
    var bytes = this.readCountBytes(16);

    for (; idx >= 0; --idx) {
        str1 = str1 + bytes[idx].toString(16).padStart(2, "0");
        str2 = str2 + bytes[idx + 4].toString(16).padStart(2, "0");
        str3 = str3 + bytes[idx + 8].toString(16).padStart(2, "0");
        str4 = str4 + bytes[idx + 12].toString(16).padStart(2, "0");
    }

    val = (str1 + str2 + str3 + str4).toUpperCase();

    this.addHexView(key, "fguidSlot", val, this.currentIdx - 16, this.currentIdx - 1);

    return val;
};

/**
 * Read 16 bytes, save in hex view and return value as string.
 *
 * @function ReaderUasset#fguidString
 * @param {string} key - name of what we read
 * @returns {string}
 * @private
 */
ReaderUasset.prototype.fguidString = function fguidString(key) {
    /** @type {string} */
    var val;
    /** @type {string} */
    var str = "";
    /** @type {number} */
    var idx = 0;
    /** @type {number[]} */
    var bytes = this.readCountBytes(16);

    for (; idx < 16; ++idx) {
        str = str + bytes[idx].toString(16).padStart(2, "0");
    }

    val = str.toUpperCase();

    this.addHexView(key, "fguidString", val, this.currentIdx - 16, this.currentIdx - 1);

    return val;
};

/**
 * Read 16 bytes, save in hex view and return value as string.
 *
 * @function ReaderUasset#fstring
 * @param {string} key - name of what we read
 * @returns {string}
 * @private
 */
ReaderUasset.prototype.fstring = function fstring(key) {
    /** @type {string} */
    var val;
    /** @type {number[]} */
    var bytes;
    /** @type {string} */
    var str = "";
    /** @type {number} */
    var counter = 0;
    /** @type {number[]} */
    var output = [];
    /** @type {string} */
    var value;
    /** @type {string} */
    var extra;
    /** @type {number} */
    var idx;
    /** @type {number} */
    var startPosition;

    var length = this.int32(key + " (fstring length)");
    if (length === 0) {
        return "";
    }

    startPosition = this.currentIdx;

    if (length > 0) {
        bytes = this.readCountBytes(length);
        for (idx = 0; idx < bytes.length - 1; ++idx) {
            str = str + String.fromCharCode(bytes[idx]);
        }

        val = str;

        this.addHexView(key, "fstring", val, startPosition, this.currentIdx - 1);

        return str;
    }

    /* eslint-disable */
    length = length * -1 * 2;
    bytes = this.readCountBytes(length);
    while (counter < bytes.length) {
        value = String.fromCharCode(bytes[counter++]);
        if (value >= 0xD800 && value <= 0xDBFF && counter < bytes.length) {
            extra = String.fromCharCode(bytes[counter++]);
            if ((extra & 0xFC00) === 0xDC00) {
                output.push(((value & 0x3FF) << 10) + (extra & 0x3FF) + 0x10000);
            } else {
                output.push(value);
                counter--;
            }
        } else {
            output.push(value);
        }
    }
    /* eslint-enable */

    val = output.join("");

    this.addHexView(key, "fstring", val, startPosition, this.currentIdx - 1);

    return val;
};

/**
 * Read n bytes.
 *
 * @function ReaderUasset#readCountBytes
 * @param {number} count - number of bytes to read.
 * @returns {number[]}
 * @private
 */
ReaderUasset.prototype.readCountBytes = function readCountBytes(count) {
    var bytes = [];
    var idx = 0;

    for (; idx < count; ++idx) {
        bytes.push(this.bytes[this.currentIdx]);
        this.currentIdx = this.currentIdx + 1;
    }

    return bytes;
};

/**
 * Add informations in HexView struct.
 *
 * @function ReaderUasset#addHexView
 * @param {string} key           - name of what we read
 * @param {string} type          - type name of what we read (int16, int32, etc...)
 * @param {string} value         - value read
 * @param {number} startPosition - start position in the file
 * @param {number} stopPosition  - stop position in the file
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.addHexView = function addHexView(key, type, value, startPosition, stopPosition) { /* eslint-disable-line max-params */
    if (this.saveHexView === false) {
        return;
    }

    this.uasset.hexView.push({
        key  : key,
        type : type,
        value: value,
        start: startPosition,
        stop : stopPosition
    });
};

/**
 * Resolve FName.
 *
 * @function ReaderUasset#resolveFName
 * @param {(number|bigint)} idx - name index or serialized FName
 * @returns {string}
 * @private
 */
ReaderUasset.prototype.resolveFName = function resolveFName(idx) {
    /** @type {number} */
    var nameIndex = Number(idx);
    /** @type {number} */
    var nameNumber = 0;
    /** @type {string} */
    var nameSuffix = "";

    if (typeof idx === "bigint") {
        nameIndex = Number(idx % BigInt("4294967296"));
        nameNumber = Number(idx / BigInt("4294967296"));
    }

    if (this.uasset.names[nameIndex]) {
        if (nameNumber > 0) {
            nameSuffix = "_" + (nameNumber - 1);
        }

        return this.uasset.names[nameIndex].Name + nameSuffix;
    }

    return "";
};
// endregion

/**
 * Read Header.
 *
 * @function ReaderUasset#readHeader
 * @returns {(Error|undefined)}
 * @private
 * @see https://github.com/EpicGames/UnrealEngine/blob/5.0/Engine/Source/Runtime/CoreUObject/Private/UObject/PackageFileSummary.cpp#L48
 */
/* eslint-disable-next-line max-lines-per-function,max-statements,complexity */
ReaderUasset.prototype.readHeader = function readHeader() {
    /** @type {number} */
    var idx;
    /** @type {number} */
    var count;
    /** @type {number} */
    var savedPackageHashStart;

    // Check file is uasset
    this.uasset.header.EPackageFileTag = this.uint32("EPackageFileTag");
    if (this.uasset.header.EPackageFileTag === EPackageFileTag.PACKAGE_FILE_TAG_SWAPPED) {
        // The package has been stored in a separate endianness
        this.useLittleEndian = false;
    }

    if (this.uasset.header.EPackageFileTag !== EPackageFileTag.PACKAGE_FILE_TAG &&
        this.uasset.header.EPackageFileTag !== EPackageFileTag.PACKAGE_FILE_TAG_SWAPPED) {
        return new Error("invalid uasset");
    }

    /**
     * Check file is not UE3
     *
     * The package file version number when this package was saved.
     *
     * Lower 16 bits stores the UE3 engine version
     * Upper 16 bits stores the UE licensee version
     * For newer packages this is -7:<br>
     * -2 indicates presence of enum-based custom versions<br>
     * -3 indicates guid-based custom versions<br>
     * -4 indicates removal of the UE3 version. Packages saved with this ID cannot be loaded in older engine versions<br>
     * -5 indicates the replacement of writing out the "UE3 version" so older versions of engine can gracefully fail to open newer packages<br>
     * -6 indicates optimizations to how custom versions are being serialized<br>
     * -7 indicates the texture allocation info has been removed from the summary<br>
     * -8 indicates that the UE5 version has been added to the summary
     * -9 indicates a contractual change in when early exits are required based on FileVersionTooNew. At or
     * after this LegacyFileVersion, we support changing the PackageFileSummary serialization format for
     * all bytes serialized after FileVersionLicensee, and that format change can be conditional on any
     * of the versions parsed before that point. All packageloaders that understand the -9
     * legacyfileformat are required to early exit without further serialization at that point if
     * FileVersionTooNew is true.
     *
     * In reality:
     * -3 is present from UE 4.0 to 4.6
     * -4 do not exist
     * -5 is present from UE 4.7 to 4.9
     * -6 is present from UE 4.10 to 4.13
     * -7 is present from UE 4.14 to 4.27
     * -8 is present from UE 5.0 to 5.5
     * -9 is present from UE 5.6 to 5.8
     */
    this.uasset.header.LegacyFileVersion = this.int32("LegacyFileVersion");
    /* eslint-disable-next-line no-magic-numbers */
    if (this.uasset.header.LegacyFileVersion === -4 || this.uasset.header.LegacyFileVersion > -3 || this.uasset.header.LegacyFileVersion < -9) {
        return new Error("unsupported version");
    }

    /**
     * Next bytes is for UE3
     * No need to check because it will always be different of -4
     */
    this.uasset.header.LegacyUE3Version = this.int32("LegacyUE3Version");

    // Check file is valid UE4
    this.uasset.header.FileVersionUE4 = this.int32("FileVersionUE4");

    // Check valid UE5
    /* eslint-disable-next-line no-magic-numbers */
    if (this.uasset.header.LegacyFileVersion <= -8) {
        this.uasset.header.FileVersionUE5 = this.int32("FileVersionUE5");
    } else {
        this.uasset.header.FileVersionUE5 = 0;
    }

    this.uasset.header.FileVersionLicenseeUE4 = this.int32("FileVersionLicenseeUE4");
    if (this.uasset.header.FileVersionUE4 === 0 && this.uasset.header.FileVersionLicenseeUE4 === 0 && this.uasset.header.FileVersionUE5 === 0) {
        return new Error("asset unversioned");
    }

    if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_PACKAGE_SAVED_HASH.value) {
        savedPackageHashStart = this.currentIdx;

        /* eslint-disable-next-line no-magic-numbers */
        this.uasset.header.SavedPackageHash = this.readCountBytes(20).map(function iter(byte) {
            return byte.toString(16).padStart(2, "0");
        }).join("");
        this.addHexView("SavedPackageHash", "data", this.uasset.header.SavedPackageHash, savedPackageHashStart, this.currentIdx - 1);

        this.uasset.header.TotalHeaderSize = this.int32("TotalHeaderSize");
    }

    count = this.int32("CustomVersions Count");
    this.uasset.header.CustomVersions = [];
    for (idx = 0; idx < count; ++idx) {
        this.uasset.header.CustomVersions.push({
            key    : this.fguidSlot("CustomVersions #" + idx + ": key"),
            version: this.int32("CustomVersions #" + idx + ": version")
        });
    }

    if (this.uasset.header.FileVersionUE5 < EUnrealEngineObjectUE5Version.VER_UE5_PACKAGE_SAVED_HASH.value) {
        this.uasset.header.TotalHeaderSize = this.int32("TotalHeaderSize");
    }

    this.uasset.header.FolderName = this.fstring("FolderName");

    this.uasset.header.PackageFlags = this.uint32("PackageFlags");

    this.uasset.header.NameCount = this.int32("NameCount");
    this.uasset.header.NameOffset = this.int32("NameOffset");

    if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_ADD_SOFTOBJECTPATH_LIST.value) {
        this.uasset.header.SoftObjectPathsCount = this.uint32("SoftObjectPathsCount");
        this.uasset.header.SoftObjectPathsOffset = this.uint32("SoftObjectPathsOffset");
    }

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_ADDED_PACKAGE_SUMMARY_LOCALIZATION_ID.value) {
        this.uasset.header.LocalizationId = this.fstring("LocalizationId");
    }

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_SERIALIZE_TEXT_IN_PACKAGES.value) {
        this.uasset.header.GatherableTextDataCount = this.int32("GatherableTextDataCount");
        this.uasset.header.GatherableTextDataOffset = this.int32("GatherableTextDataOffset");
    }

    this.uasset.header.ExportCount = this.int32("ExportCount");
    this.uasset.header.ExportOffset = this.int32("ExportOffset");

    this.uasset.header.ImportCount = this.int32("ImportCount");
    this.uasset.header.ImportOffset = this.int32("ImportOffset");

    if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_VERSE_CELLS.value) {
        this.uasset.header.CellExportCount = this.int32("CellExportCount");
        this.uasset.header.CellExportOffset = this.int32("CellExportOffset");
        this.uasset.header.CellImportCount = this.int32("CellImportCount");
        this.uasset.header.CellImportOffset = this.int32("CellImportOffset");
    }

    if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_METADATA_SERIALIZATION_OFFSET.value) {
        this.uasset.header.MetadataOffset = this.int32("MetadataOffset");
    }

    this.uasset.header.DependsOffset = this.int32("DependsOffset");

    if (this.uasset.header.FileVersionUE4 < EUnrealEngineObjectUE4Version.VER_UE4_OLDEST_LOADABLE_PACKAGE.value) {
        return new Error("asset too old");
    }

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_ADD_STRING_ASSET_REFERENCES_MAP.value) {
        this.uasset.header.SoftPackageReferencesCount = this.int32("SoftPackageReferencesCount");
        this.uasset.header.SoftPackageReferencesOffset = this.int32("SoftPackageReferencesOffset");
    }

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_ADDED_SEARCHABLE_NAMES.value) {
        this.uasset.header.SearchableNamesOffset = this.int32("SearchableNamesOffset");
    }

    this.uasset.header.ThumbnailTableOffset = this.int32("ThumbnailTableOffset");

    if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_IMPORT_TYPE_HIERARCHIES.value) {
        this.uasset.header.ImportTypeHierarchiesCount = this.int32("ImportTypeHierarchiesCount");
        this.uasset.header.ImportTypeHierarchiesOffset = this.int32("ImportTypeHierarchiesOffset");
    }

    if (this.uasset.header.FileVersionUE5 < EUnrealEngineObjectUE5Version.VER_UE5_PACKAGE_SAVED_HASH.value) {
        this.uasset.header.Guid = this.fguidString("Guid");
    }

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_ADDED_PACKAGE_OWNER.value) {
        this.uasset.header.PersistentGuid = this.fguidString("PersistentGuid");
    }

    // eslint-disable-next-line stylistic/max-len
    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_ADDED_PACKAGE_OWNER.value && this.uasset.header.FileVersionUE4 < EUnrealEngineObjectUE4Version.VER_UE4_NON_OUTER_PACKAGE_IMPORT.value) {
        this.uasset.header.OwnerPersistentGuid = this.fguidString("OwnerPersistentGuid");
    }

    count = this.int32("Generations Count");
    this.uasset.header.Generations = [];
    for (idx = 0; idx < count; ++idx) {
        this.uasset.header.Generations.push({
            exportCount: this.int32("Generations #" + idx + ": export count"),
            nameCount  : this.int32("Generations #" + idx + ": name count)")
        });
    }

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_ENGINE_VERSION_OBJECT.value) {
        this.uasset.header.SavedByEngineVersion = String(this.uint16("SavedByEngineVersion Major"));
        this.uasset.header.SavedByEngineVersion = this.uasset.header.SavedByEngineVersion + "." + this.uint16("SavedByEngineVersion Minor");
        this.uasset.header.SavedByEngineVersion = this.uasset.header.SavedByEngineVersion + "." + this.uint16("SavedByEngineVersion Patch");
        this.uasset.header.SavedByEngineVersion = this.uasset.header.SavedByEngineVersion + "-" + this.uint32("SavedByEngineVersion Changelist");
        this.uasset.header.SavedByEngineVersion = this.uasset.header.SavedByEngineVersion + "+" + this.fstring("SavedByEngineVersion Branch");
    } else {
        this.uasset.header.EngineChangelist = this.int32("EngineChangelist");
    }

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_PACKAGE_SUMMARY_HAS_COMPATIBLE_ENGINE_VERSION.value) {
        this.uasset.header.CompatibleWithEngineVersion = String(this.uint16("CompatibleWithEngineVersion Major"));
        this.uasset.header.CompatibleWithEngineVersion = this.uasset.header.CompatibleWithEngineVersion + "." + this.uint16("CompatibleWithEngineVersion Minor");
        this.uasset.header.CompatibleWithEngineVersion = this.uasset.header.CompatibleWithEngineVersion + "." + this.uint16("CompatibleWithEngineVersion Patch");
        this.uasset.header.CompatibleWithEngineVersion = this.uasset.header.CompatibleWithEngineVersion + "-" + this.uint32("CompatibleWithEngineVersion Changelist");
        this.uasset.header.CompatibleWithEngineVersion = this.uasset.header.CompatibleWithEngineVersion + "+" + this.fstring("CompatibleWithEngineVersion Branch");
    } else {
        this.uasset.header.CompatibleWithEngineVersion = this.uasset.header.SavedByEngineVersion;
    }

    this.uasset.header.CompressionFlags = this.uint32("CompressionFlags");

    count = this.int32("CompressedChunks Count");
    if (count > 0) {
        return new Error("asset compressed");
    }

    this.uasset.header.PackageSource = this.uint32("PackageSource");

    count = this.uint32("AdditionalPackagesToCook Count");
    this.uasset.header.AdditionalPackagesToCook = [];
    if (count > 0) {
        return new Error("AdditionalPackagesToCook has items");
    }

    /* eslint-disable-next-line no-magic-numbers */
    if (this.uasset.header.LegacyFileVersion > -7) {
        this.uasset.header.NumTextureAllocations = this.int32("NumTextureAllocations");
    }

    this.uasset.header.AssetRegistryDataOffset = this.int32("AssetRegistryDataOffset");
    this.uasset.header.BulkDataStartOffset = this.int64("BulkDataStartOffset");

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_WORLD_LEVEL_INFO.value) {
        this.uasset.header.WorldTileInfoDataOffset = this.int32("WorldTileInfoDataOffset");
    }

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_CHANGED_CHUNKID_TO_BE_AN_ARRAY_OF_CHUNKIDS.value) {
        count = this.int32("ChunkIDs Count");
        this.uasset.header.ChunkIDs = [];
        if (count > 0) {
            return new Error("ChunkIDs has items");
        }
    } else if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_ADDED_CHUNKID_TO_ASSETDATA_AND_UPACKAGE.value) {
        this.uasset.header.ChunkID = this.int32("ChunkID");
    }

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_PRELOAD_DEPENDENCIES_IN_COOKED_EXPORTS.value) {
        this.uasset.header.PreloadDependencyCount = this.int32("PreloadDependencyCount");
        this.uasset.header.PreloadDependencyOffset = this.int32("PreloadDependencyOffset");
    } else {
        this.uasset.header.PreloadDependencyCount = -1;
        this.uasset.header.PreloadDependencyOffset = 0;
    }

    if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_NAMES_REFERENCED_FROM_EXPORT_DATA.value) {
        this.uasset.header.NamesReferencedFromExportDataCount = this.int32("NamesReferencedFromExportDataCount");
    }

    if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_PAYLOAD_TOC.value) {
        this.uasset.header.PayloadTocOffset = this.int64("PayloadTocOffset");
    } else {
        this.uasset.header.PayloadTocOffset = -1;
    }

    if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_DATA_RESOURCES.value) {
        this.uasset.header.DataResourceOffset = this.int32("DataResourceOffset");
    }

    return undefined;
};

/**
 * Read Names.
 *
 * @function ReaderUasset#readNames
 * @returns {undefined}
 * @private
 * @see https://github.com/EpicGames/UnrealEngine/blob/5.0/Engine/Source/Runtime/Core/Private/UObject/UnrealNames.cpp#L2736
 */
ReaderUasset.prototype.readNames = function readNames() {
    var idx = 0;
    var count = this.uasset.header.NameCount;
    this.currentIdx = this.uasset.header.NameOffset;

    /**
     * Hashes: These are not used anymore but recalculated on save to maintain serialization format
     * GetRawNonCasePreservingHash -> return FCrc::Strihash_DEPRECATED(Source) & 0xFFFF;
     * GetRawCasePreservingHash -> return FCrc::StrCrc32(Source) & 0xFFFF;
     */

    for (; idx < count; ++idx) {
        if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_NAME_HASHES_SERIALIZED.value) {
            this.uasset.names.push({
                Name                 : this.fstring("Name #" + (idx + 1) + ": string"),
                NonCasePreservingHash: this.uint16("Name #" + (idx + 1) + ": NonCasePreservingHash"),
                CasePreservingHash   : this.uint16("Name #" + (idx + 1) + ": CasePreservingHash")
            });
        } else {
            this.uasset.names.push({
                Name: this.fstring("Name #" + (idx + 1) + ": string")
            });
        }
    }
};

/**
 * Read the package's soft object path table.
 *
 * @function readSoftObjectPaths
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readSoftObjectPaths = function readSoftObjectPaths() {
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var count = this.uasset.header.SoftObjectPathsCount || 0;
    /** @type {number} */
    var packageName;
    /** @type {number} */
    var assetName;
    /** @type {number} */
    var assetPathName;
    /** @type {string} */
    var subPathString;

    this.uasset.softObjectPaths = [];
    if (count <= 0) {
        return;
    }

    this.currentIdx = this.uasset.header.SoftObjectPathsOffset;

    for (; idx < count; ++idx) {
        if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_FSOFTOBJECTPATH_REMOVE_ASSET_PATH_FNAMES.value) {
            packageName = this.uint64("SoftObjectPaths #" + (idx + 1) + ": packageName");
            assetName = this.uint64("SoftObjectPaths #" + (idx + 1) + ": assetName");
        } else {
            assetPathName = this.uint64("SoftObjectPaths #" + (idx + 1) + ": assetPathName");
        }

        subPathString = this.fstring("SoftObjectPaths #" + (idx + 1) + ": subPathString");

        this.uasset.softObjectPaths.push({
            assetPathName: assetPathName,
            packageName  : packageName,
            assetName    : assetName,
            subPathString: subPathString
        });
    }
};

/**
 * Read Metadata for the hexView.
 *
 * @function ReaderUasset#readMetadata
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readMetadataForHexView = function readMetadataForHexView() {
    /** @type {number} */
    var start = this.uasset.header.MetadataOffset;
    /** @type {number} */
    var stop = this.bytes.length;
    /** @type {Array} */
    var offsets = [
        this.uasset.header.NameOffset,
        this.uasset.header.SoftObjectPathsOffset,
        this.uasset.header.GatherableTextDataOffset,
        this.uasset.header.ExportOffset,
        this.uasset.header.ImportOffset,
        this.uasset.header.DependsOffset,
        this.uasset.header.SoftPackageReferencesOffset,
        this.uasset.header.SearchableNamesOffset,
        this.uasset.header.ThumbnailTableOffset,
        this.uasset.header.AssetRegistryDataOffset,
        this.uasset.header.PreloadDependencyOffset,
        Number(this.uasset.header.BulkDataStartOffset)
    ];
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var count = offsets.length;
    /** @type {number} */
    var offset;

    if (this.saveHexView === false) {
        return;
    }

    if (!Number.isInteger(start) || start <= 0 || start >= this.bytes.length) {
        return;
    }

    for (; idx < count; ++idx) {
        offset = offsets[idx];
        if (Number(offset) && offset > start && offset < stop) {
            stop = offset;
        }
    }

    if (stop > start) {
        this.addHexView("Package metadata", "data", (stop - start) + " bytes", start, stop - 1);
    }

    /* eslint-disable-next-line no-magic-numbers */
    if (start >= 4 && this.bytes[start - 4] === 0 && this.bytes[start - 3] === 0 && this.bytes[start - 2] === 0 && this.bytes[start - 1] === 0 &&
        !this.uasset.hexView.some(function someHexView(entry) {
            return entry.start <= start - 1 && entry.stop >= start - 4;
        })
    ) {
        this.addHexView("Package metadata alignment", "data", "4 bytes", start - 4, start - 1);
    }
};

/**
 * Read Gatherable Text Data.
 *
 * @function ReaderUasset#readGatherableTextData
 * @returns {Error|undefined}
 * @private
 * @see https://github.com/EpicGames/UnrealEngine/blob/5.0/Engine/Source/Runtime/Core/Private/Internationalization/GatherableTextData.cpp
 */
ReaderUasset.prototype.readGatherableTextData = function readGatherableTextData() {
    /** @type {GatherableTextData} */
    var gatherableTextData;
    /** @type {SourceSiteContexts} */
    var sourceSiteContexts;
    /** @type {number} */
    var countSourceSiteContexts;
    /** @type {number} */
    var idxSourceSiteContexts;
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var count = this.uasset.header.GatherableTextDataCount;

    this.currentIdx = this.uasset.header.GatherableTextDataOffset;

    this.uasset.gatherableTextData = [];
    for (; idx < count; ++idx) {
        gatherableTextData = {};

        gatherableTextData.NamespaceName = this.fstring("GatherableTextData #" + (idx + 1) + ": NamespaceName");

        gatherableTextData.SourceData = {
            SourceString        : this.fstring("GatherableTextData #" + (idx + 1) + ": SourceData.SourceString"),
            SourceStringMetaData: {
                ValueCount: this.int32("GatherableTextData #" + (idx + 1) + ": SourceData.CountSourceStringMetaData"),
                Values    : []
            }
        };

        if (gatherableTextData.SourceData.SourceStringMetaData.ValueCount > 0) {
            return new Error("unsupported SourceStringMetaData from readGatherableTextData");
        }

        gatherableTextData.SourceSiteContexts = [];
        countSourceSiteContexts = this.int32("GatherableTextData #" + (idx + 1) + ": CountSourceSiteContexts");
        for (idxSourceSiteContexts = 0; idxSourceSiteContexts < countSourceSiteContexts; ++idxSourceSiteContexts) {
            sourceSiteContexts = {};
            sourceSiteContexts.KeyName = this.fstring("GatherableTextData #" + (idx + 1) + " - SourceSiteContexts #" + (idxSourceSiteContexts + 1) + ": KeyName");
            sourceSiteContexts.SiteDescription = this.fstring("GatherableTextData #" + (idx + 1) + " - SourceSiteContexts #" + (idxSourceSiteContexts + 1) + ": SiteDescription");
            sourceSiteContexts.IsEditorOnly = this.uint32("GatherableTextData #" + (idx + 1) + " - SourceSiteContexts #" + (idxSourceSiteContexts + 1) + ": IsEditorOnly");
            sourceSiteContexts.IsOptional = this.uint32("GatherableTextData #" + (idx + 1) + " - SourceSiteContexts #" + (idxSourceSiteContexts + 1) + ": IsOptional");

            sourceSiteContexts.InfoMetaData = {
                ValueCount: this.int32("GatherableTextData #" + (idx + 1) + " - SourceSiteContexts #" + (idxSourceSiteContexts + 1) + ": CountInfoMetaData"),
                Values    : []
            };

            if (sourceSiteContexts.InfoMetaData.ValueCount > 0) {
                return new Error("unsupported SourceSiteContexts.InfoMetaData from readGatherableTextData");
            }

            sourceSiteContexts.KeyMetaData = {
                ValueCount: this.int32("GatherableTextData #" + (idx + 1) + " - SourceSiteContexts #" + (idxSourceSiteContexts + 1) + ": CountKeyMetaData"),
                Values    : []
            };

            if (sourceSiteContexts.KeyMetaData.ValueCount > 0) {
                return new Error("unsupported SourceSiteContexts.KeyMetaData from readGatherableTextData");
            }

            gatherableTextData.SourceSiteContexts.push(sourceSiteContexts);
        }

        this.uasset.gatherableTextData.push(gatherableTextData);
    }

    return undefined;
};

/**
 * Read Imports.
 *
 * @function ReaderUasset#readImports
 * @returns {undefined}
 * @private
 * @see https://github.com/EpicGames/UnrealEngine/blob/5.0/Engine/Source/Runtime/CoreUObject/Private/UObject/ObjectResource.cpp#L302
 */
ReaderUasset.prototype.readImports = function readImports() {
    var idx = 0;
    /** @type {number} */
    var classPackage;
    /** @type {number} */
    var className;
    /** @type {number} */
    var outerIndex;
    /** @type {number} */
    var objectName;
    /** @type {number} */
    var packageName = 0;
    /** @type {number} */
    var bImportOptional = 0;
    /** @type {number} */
    var count = this.uasset.header.ImportCount;

    this.currentIdx = this.uasset.header.ImportOffset;

    this.uasset.imports.Imports = [];
    for (; idx < count; ++idx) {
        classPackage = this.uint64("Import #" + (idx + 1) + ": classPackage");
        className = this.uint64("Import #" + (idx + 1) + ": className");
        outerIndex = this.int32("Import #" + (idx + 1) + ": outerIndex");
        objectName = this.uint64("Import #" + (idx + 1) + ": objectName");

        if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_NON_OUTER_PACKAGE_IMPORT.value) {
            packageName = this.uint64("Import #" + (idx + 1) + ": packageName");
        }

        if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_OPTIONAL_RESOURCES.value) {
            bImportOptional = this.int32("Import #" + (idx + 1) + ": importOptional");
        }

        this.uasset.imports.Imports.push({
            classPackage   : this.resolveFName(classPackage),
            className      : this.resolveFName(className),
            outerIndex     : outerIndex,
            objectName     : this.resolveFName(objectName),
            packageName    : this.resolveFName(packageName),
            bImportOptional: bImportOptional
        });
    }
};

/**
 * Read Exports.
 *
 * @function ReaderUasset#readExports
 * @returns {undefined}
 * @private
 * @see https://github.com/EpicGames/UnrealEngine/blob/5.0/Engine/Source/Runtime/CoreUObject/Private/UObject/ObjectResource.cpp#L113
 * @todo Data are HERE, need to find how to read that
 */
/* eslint-disable-next-line max-statements,max-lines-per-function */
ReaderUasset.prototype.readExports = function readExports() {
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var count;
    /** @type {number} */
    var nodeNameRef;
    /** @type {number} */
    var classIndex;
    /** @type {number} */
    var superIndex;
    /** @type {number} */
    var templateIndex = 0;
    /** @type {number} */
    var outerIndex;
    /** @type {number} */
    var objectName;
    /** @type {number} */
    var objectFlags;
    /** @type {number} */
    var serialSize;
    /** @type {number} */
    var serialOffset;
    /** @type {number} */
    var bForcedExport;
    /** @type {number} */
    var bNotForClient;
    /** @type {number} */
    var bNotForServer;
    /** @type {string} */
    var packageGuid;
    /** @type {number} */
    var bIsInherited;
    /** @type {number} */
    var packageFlags;
    /** @type {number} */
    var bNotAlwaysLoadedForEditorGame = 0;
    /** @type {number} */
    var bIsAsset = 0;
    /** @type {number} */
    var bGeneratePublicHash = 0;
    /** @type {number} */
    var firstExportDependency = 0;
    /** @type {number} */
    var serializationBeforeSerializationDependencies = 0;
    /** @type {number} */
    var createBeforeSerializationDependencies = 0;
    /** @type {number} */
    var serializationBeforeCreateDependencies = 0;
    /** @type {number} */
    var createBeforeCreateDependencies = 0;
    /** @type {bigint} */
    var scriptSerializationStartOffset = 0;
    /** @type {bigint} */
    var scriptSerializationStopOffset = 0;
    /** @type {number} */
    var serialDataEnd;

    this.currentIdx = this.uasset.header.ExportOffset;

    count = this.uasset.header.ExportCount;
    this.uasset.exports = [];
    for (; idx < count; ++idx) {
        classIndex = this.int32("Export #" + (idx + 1) + ": classIndex");
        superIndex = this.int32("Export #" + (idx + 1) + ": superIndex");

        if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_TEMPLATEINDEX_IN_COOKED_EXPORTS.value) {
            templateIndex = this.int32("Export #" + (idx + 1) + ": templateIndex");
        }

        outerIndex = this.int32("Export #" + (idx + 1) + ": outerIndex");
        objectName = this.uint64("Export #" + (idx + 1) + ": objectName");
        objectFlags = this.uint32("Export #" + (idx + 1) + ": objectFlags");

        if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_64BIT_EXPORTMAP_SERIALSIZES.value) {
            serialSize = this.int64("Export #" + (idx + 1) + ": serialSize");
            serialOffset = this.int64("Export #" + (idx + 1) + ": serialOffset");
        } else {
            serialSize = this.int32("Export #" + (idx + 1) + ": serialSize");
            serialOffset = this.int32("Export #" + (idx + 1) + ": serialOffset");
        }

        bForcedExport = this.int32("Export #" + (idx + 1) + ": bForcedExport");
        bNotForClient = this.int32("Export #" + (idx + 1) + ": bNotForClient");
        bNotForServer = this.int32("Export #" + (idx + 1) + ": bNotForServer");

        if (this.uasset.header.FileVersionUE5 < EUnrealEngineObjectUE5Version.VER_UE5_REMOVE_OBJECT_EXPORT_PACKAGE_GUID.value) {
            packageGuid = this.fguidString("Export #" + (idx + 1) + ": packageGuid");
        } else {
            packageGuid = "";
        }

        if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_TRACK_OBJECT_EXPORT_IS_INHERITED.value) {
            bIsInherited = this.int32("Export #" + (idx + 1) + ": bIsInherited");
        }

        packageFlags = this.uint32("Export #" + (idx + 1) + ": packageFlags");

        if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_LOAD_FOR_EDITOR_GAME.value) {
            bNotAlwaysLoadedForEditorGame = this.int32("Export #" + (idx + 1) + ": bNotAlwaysLoadedForEditorGame");
        }

        if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_COOKED_ASSETS_IN_EDITOR_SUPPORT.value) {
            bIsAsset = this.int32("Export #" + (idx + 1) + ": bIsAsset");
        }

        if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_OPTIONAL_RESOURCES.value) {
            bGeneratePublicHash = this.int32("Export #" + (idx + 1) + ": bGeneratePublicHash");
        }

        if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_PRELOAD_DEPENDENCIES_IN_COOKED_EXPORTS.value) {
            firstExportDependency = this.int32("Export #" + (idx + 1) + ": firstExportDependency");
            serializationBeforeSerializationDependencies = this.int32("Export #" + (idx + 1) + ": serializationBeforeSerializationDependencies");
            createBeforeSerializationDependencies = this.int32("Export #" + (idx + 1) + ": createBeforeSerializationDependencies");
            serializationBeforeCreateDependencies = this.int32("Export #" + (idx + 1) + ": serializationBeforeCreateDependencies");
            createBeforeCreateDependencies = this.int32("Export #" + (idx + 1) + ": createBeforeCreateDependencies");
        }

        if (this.uasset.header.FileVersionUE5 >= EUnrealEngineObjectUE5Version.VER_UE5_SCRIPT_SERIALIZATION_OFFSET.value) {
            scriptSerializationStartOffset = this.int64("Export #" + (idx + 1) + ": scriptSerializationStartOffset");
            scriptSerializationStopOffset = this.int64("Export #" + (idx + 1) + ": scriptSerializationStopOffset");
        }

        this.uasset.exports.push({
            classIndex                                  : classIndex,
            superIndex                                  : superIndex,
            templateIndex                               : templateIndex,
            outerIndex                                  : outerIndex,
            objectName                                  : this.resolveFName(objectName),
            objectFlags                                 : objectFlags,
            serialSize                                  : serialSize,
            serialOffset                                : serialOffset,
            bForcedExport                               : bForcedExport,
            bNotForClient                               : bNotForClient,
            bNotForServer                               : bNotForServer,
            packageGuid                                 : packageGuid,
            bIsInherited                                : bIsInherited,
            packageFlags                                : packageFlags,
            bNotAlwaysLoadedForEditorGame               : bNotAlwaysLoadedForEditorGame,
            bIsAsset                                    : bIsAsset,
            bGeneratePublicHash                         : bGeneratePublicHash,
            firstExportDependency                       : firstExportDependency,
            serializationBeforeSerializationDependencies: serializationBeforeSerializationDependencies,
            createBeforeSerializationDependencies       : createBeforeSerializationDependencies,
            serializationBeforeCreateDependencies       : serializationBeforeCreateDependencies,
            createBeforeCreateDependencies              : createBeforeCreateDependencies,
            scriptSerializationStartOffset              : scriptSerializationStartOffset,
            scriptSerializationStopOffset               : scriptSerializationStopOffset,
            data                                        : []
        });
    }

    for (idx = 0; idx < count; ++idx) {
        if (this.uasset.exports[idx].serialSize <= 0) {
            continue;
        }

        this.currentIdx = Number(this.uasset.exports[idx].serialOffset);

        // Data are HERE, need to find how to read that

        nodeNameRef = this.uint64("Exports #" + (idx + 1) + ": data");
        this.uasset.exports[idx].data.push(this.resolveFName(nodeNameRef));
        this.uasset.exports[idx].data.push(this.uint32("flags"));

        serialDataEnd = Number(this.uasset.exports[idx].serialOffset) + Number(this.uasset.exports[idx].serialSize);
        if (this.currentIdx < serialDataEnd) {
            this.addHexView("Export #" + (idx + 1) + ": serialized object data", "data", (serialDataEnd - this.currentIdx) + "bytes", this.currentIdx, serialDataEnd - 1);
        }
    }
};

/**
 * Read Depends.
 *
 * @function ReaderUasset#readDepends
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readDepends = function readDepends() {
    /** @type {number} */
    var idxExport = 0;
    /** @type {number} */
    var countExport;
    /** @type {number} */
    var idxDepends;
    /** @type {number} */
    var countDepends;

    this.uasset.depends.Depends = [];

    if (this.uasset.header.DependsOffset <= 0) {
        return;
    }

    this.currentIdx = this.uasset.header.DependsOffset;

    countExport = this.uasset.header.ExportCount;

    for (; idxExport < countExport; ++idxExport) {
        countDepends = this.int32("Depends #" + (idxExport + 1) + ": Count");

        for (idxDepends = 0; idxDepends < countDepends; ++idxDepends) {
            this.uasset.depends.Depends.push({
                FPackageIndex: this.int32("Depends #" + (idxExport + 1) + ": FPackageIndex #" + (idxDepends + 1))
            });
        }
    }
};

/**
 * Read Soft Package References.
 *
 * @function ReaderUasset#readSoftPackageReferences
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readSoftPackageReferences = function readSoftPackageReferences() {
    /** @type {number} */
    var nameIndex;
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var count;

    this.currentIdx = this.uasset.header.SoftPackageReferencesOffset;

    count = this.uasset.header.SoftPackageReferencesCount;
    this.uasset.softPackageReferences = [];
    for (; idx < count; ++idx) {
        nameIndex = this.uint64("SoftPackageReferences #" + (idx + 1) + ": SoftPackageReferences");
        this.uasset.softPackageReferences.push({
            assetPathName: this.resolveFName(nameIndex)
        });
    }
};

/**
 * Read Searchable Names.
 *
 * @function ReaderUasset#readSearchableNames
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readSearchableNames = function readSearchableNames() {
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var count;
    /** @type {number} */
    var collectionIndex;
    /** @type {number} */
    var countNames;
    /** @type {number} */
    var idxNames;

    this.uasset.searchableNames = [];

    if (this.uasset.header.FileVersionUE4 < EUnrealEngineObjectUE4Version.VER_UE4_ADDED_SEARCHABLE_NAMES.value) {
        return;
    }

    this.currentIdx = this.uasset.header.SearchableNamesOffset;

    count = this.int32("CountSearchableNames");

    for (; idx < count; ++idx) {
        collectionIndex = this.int32("SearchableNames #" + (idx + 1) + ": Collection Index");
        countNames = this.int32("SearchableNames #" + (idx + 1) + ": Names Count");

        this.uasset.searchableNames.push({
            CollectionIndex: collectionIndex,
            Names          : []
        });

        for (idxNames = 0; idxNames < countNames; ++idxNames) {
            this.uasset.searchableNames[idx].Names.push(this.uint64("SearchableNames #" + (idx + 1) + ": Name #" + (idxNames + 1)));
        }
    }
};

/**
 * Read Thumbnails.
 *
 * @function ReaderUasset#readThumbnails
 * @returns {undefined}
 * @private
 * @see https://github.com/EpicGames/UnrealEngine/blob/5.0/Engine/Source/Runtime/Core/Private/Misc/ObjectThumbnail.cpp#L42
 */
ReaderUasset.prototype.readThumbnails = function readThumbnails() {
    /** @type {number} */
    var pos;
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var count;
    /** @type {number} */
    var imageWidth;
    /** @type {number} */
    var imageHeight;
    /** @type {string} */
    var imageFormat;
    /** @type {number} */
    var imageSizeData;
    /** @type {number[]} */
    var imageData;

    this.currentIdx = this.uasset.header.ThumbnailTableOffset;

    count = this.int32("Thumbnails Count");
    this.uasset.thumbnails.Index = [];
    this.uasset.thumbnails.Thumbnails = [];
    for (; idx < count; ++idx) {
        this.uasset.thumbnails.Index.push({
            AssetClassName              : this.fstring("Thumbnails #" + (idx + 1) + ": assetClassName"),
            ObjectPathWithoutPackageName: this.fstring("Thumbnails #" + (idx + 1) + ": objectPathWithoutPackageName"),
            FileOffset                  : this.int32("Thumbnails #" + (idx + 1) + ": fileOffset")
        });
    }

    for (idx = 0; idx < count; ++idx) {
        this.currentIdx = this.uasset.thumbnails.Index[idx].FileOffset;

        imageWidth = this.int32("Thumbnails #" + (idx + 1) + ": imageWidth");
        imageHeight = this.int32("Thumbnails #" + (idx + 1) + ": imageHeight");
        imageFormat = "PNG";

        if (imageHeight < 0) {
            imageFormat = "JPEG";
            imageHeight = imageHeight * -1;
        }

        imageData = [];
        imageSizeData = this.int32("Thumbnails #" + (idx + 1) + ": imageSizeData");
        if (imageSizeData > 0) {
            pos = this.currentIdx;
            imageData = this.readCountBytes(imageSizeData);
            this.addHexView("Thumbnails #" + (idx + 1) + ": imageData", "data", imageData.join(""), pos, this.currentIdx - 1);
        }

        this.uasset.thumbnails.Thumbnails.push({
            ImageWidth   : imageWidth,
            ImageHeight  : imageHeight,
            ImageFormat  : imageFormat,
            ImageSizeData: imageSizeData,
            ImageData    : imageData
        });
    }
};

/**
 * Read Asset Registry Data.
 *
 * @function ReaderUasset#readAssetRegistryData
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readAssetRegistryData = function readAssetRegistryData() {
    /** @type {number} */
    var idx;
    /** @type {number} */
    var count;
    /** @type {number} */
    var idxTag;
    /** @type {number} */
    var countTag;
    /** @type {number} */
    var nextOffset = this.uasset.header.TotalHeaderSize;

    if (this.uasset.header.AssetRegistryDataOffset <= 0) {
        this.uasset.assetRegistryData.DependencyDataOffset = 0;
        this.uasset.assetRegistryData.size = 0;
        this.uasset.assetRegistryData.data = [];

        return;
    }

    this.currentIdx = this.uasset.header.AssetRegistryDataOffset;

    if (this.uasset.header.WorldTileInfoDataOffset > 0) {
        nextOffset = this.uasset.header.WorldTileInfoDataOffset;
    }

    this.uasset.assetRegistryData.size = nextOffset - this.uasset.header.AssetRegistryDataOffset;

    if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_ASSETREGISTRY_DEPENDENCYFLAGS.value) {
        this.uasset.assetRegistryData.DependencyDataOffset = this.int64("DependencyDataOffset");
    } else {
        this.uasset.assetRegistryData.DependencyDataOffset = 0;
    }

    this.uasset.assetRegistryData.data = [];
    count = this.int32("AssetRegistryData Count");
    for (idx = 0; idx < count; ++idx) {
        this.uasset.assetRegistryData.data.push({
            ObjectPath     : this.fstring("ObjectPath"),
            ObjectClassName: this.fstring("ObjectClassName"),
            Tags           : []
        });

        countTag = this.int32("AssetRegistryData Tag Count");
        for (idxTag = 0; idxTag < countTag; ++idxTag) {
            this.uasset.assetRegistryData.data[idx].Tags.push({
                Key  : this.fstring("key"),
                Value: this.fstring("value")
            });
        }
    }
};

/**
 * Read Import Type Hierarchies.
 *
 * @function ReaderUasset#readImportTypeHierarchies
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readImportTypeHierarchies = function readImportTypeHierarchies() {
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var idxType;
    /** @type {number} */
    var count;
    /** @type {number} */
    var superTypeCount;
    /** @type {number} */
    var packageIndex;
    /** @type {Array} */
    var superTypes;

    this.uasset.importTypeHierarchies = [];

    if (!Number.isInteger(this.uasset.header.ImportTypeHierarchiesOffset) || this.uasset.header.ImportTypeHierarchiesOffset <= 0) {
        return;
    }

    this.currentIdx = this.uasset.header.ImportTypeHierarchiesOffset;

    count = this.int32("ImportTypeHierarchiesCount");

    if (count < 0 || count !== this.uasset.header.ImportTypeHierarchiesCount || count > this.uasset.header.ImportCount) {
        return;
    }

    for (; idx < count; ++idx) {
        packageIndex = this.int32("Import Type Hierarchy #" + (idx + 1) + ": package index");
        superTypeCount = this.int32("Import Type Hierarchy #" + (idx + 1) + ": super type count");

        /* eslint-disable-next-line no-magic-numbers */
        if (superTypeCount < 0 || superTypeCount > Math.floor((this.bytes.length - this.currentIdx) / 32)) {
            return;
        }

        superTypes = [];

        for (idxType = 0; idxType < superTypeCount; ++idxType) {
            superTypes.push({
                ClassName       : this.uint64("Import Type Hierarchy #" + (idx + 1) + ": super type #" + (idxType + 1) + ": class name"),
                ClassPackageName: this.uint64("Import Type Hierarchy #" + (idx + 1) + ": super type #" + (idxType + 1) + ": class package name"),
                PackageName     : this.uint64("Import Type Hierarchy #" + (idx + 1) + ": super type #" + (idxType + 1) + ": package name"),
                TypeName        : this.uint64("Import Type Hierarchy #" + (idx + 1) + ": super type #" + (idxType + 1) + ": type name")
            });
        }

        this.uasset.importTypeHierarchies.push({
            PackageIndex: packageIndex,
            SuperTypes  : superTypes
        });
    }
};

/**
 * Read Asset Registry Dependency for Hex View.
 *
 * @function ReaderUasset#readAssetRegistryDependencyDataForHexView
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readAssetRegistryDependencyDataForHexView = function readAssetRegistryDependencyDataForHexView() {
    /** @type {number} */
    var start = Number(this.uasset.assetRegistryData.DependencyDataOffset || 0);
    /** @type {number} */
    var stop = this.bytes.length;
    /** @type {number} */
    var idx = 0;
    /** @type {Array} */
    var offsets = [Number(this.uasset.header.BulkDataStartOffset), Number(this.uasset.header.PayloadTocOffset)];

    if (this.saveHexView === false) {
        return;
    }

    this.uasset.exports.forEach(function eachExport(exp) {
        var offset = Number(exp.serialOffset);
        if (offset > start && offset < stop) {
            stop = offset;
        }
    });

    for (; idx < offsets.length; ++idx) {
        if (offsets[idx] > start && offsets[idx] < stop) {
            stop = offsets[idx];
        }
    }

    if (start > 0 && start < stop) {
        this.addHexView("Asset Registry Dependency Data", "data", (stop - start) + " bytes", start, stop - 1);
    }
};

/**
 * Read Preload Dependency.
 *
 * @function ReaderUasset#readPreloadDependency
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readPreloadDependency = function readPreloadDependency() {
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var count = this.uasset.header.PreloadDependencyCount;

    this.uasset.preloadDependency.data = [];

    if (count <= 0 || this.uasset.header.PreloadDependencyOffset <= 0) {
        return;
    }

    this.currentIdx = this.uasset.header.PreloadDependencyOffset;

    for (; idx < count; ++idx) {
        this.uasset.preloadDependency.data.push(this.int32("PreloadDependency #" + (idx + 1)));
    }
};

/**
 * Read Bulk Data Start.
 *
 * @function ReaderUasset#readBulkDataStart
 * @returns {undefined}
 * @private
 */
ReaderUasset.prototype.readBulkDataStart = function readBulkDataStart() {
    /** @type {number} */
    var start = Number(this.uasset.header.BulkDataStartOffset);
    /** @type {number} */
    var payloadTocOffset = Number(this.uasset.header.PayloadTocOffset);
    /** @type {number} */
    var stop = this.bytes.length;

    if (payloadTocOffset > start && payloadTocOffset < stop) {
        stop = payloadTocOffset;
    }

    if (start > 0 && start < stop) {
        this.addHexView("Bulk Data", "data", (stop - start) + " bytes", start, stop - 1);
    }

    if (payloadTocOffset > 0 && payloadTocOffset < this.bytes.length) {
        this.addHexView("Payload table of contents", "data", (this.bytes.length - payloadTocOffset) + " bytes", payloadTocOffset, this.bytes.length - 1);
    }

    this.currentIdx = start;
};

/**
 * Analyze Uasset.
 *
 * @function ReaderUasset#analyze
 * @param {Uint8Array} bytes       - bytes read from file
 * @param {boolean}    saveHexView - if true save all informations to debug
 * @returns {(Error|Uasset)}
 * @public
 */
ReaderUasset.prototype.analyze = function analyze(bytes, saveHexView) {
    /** @type {(Error|undefined)} */
    var err;

    this.currentIdx = 0;
    this.bytes = bytes;
    this.saveHexView = saveHexView || false;
    this.useLittleEndian = true;

    err = this.readHeader();
    if (err !== undefined) {
        return err;
    }

    this.readNames();
    this.readSoftObjectPaths();
    this.readMetadataForHexView();

    err = this.readGatherableTextData();
    if (err !== undefined) {
        return err;
    }

    this.readImports();
    this.readExports();
    this.readDepends();
    this.readSoftPackageReferences();
    this.readSearchableNames();
    this.readThumbnails();
    this.readAssetRegistryData();
    this.readImportTypeHierarchies();
    this.readAssetRegistryDependencyDataForHexView();
    this.readPreloadDependency();
    this.readBulkDataStart();

    this.uasset.hexView.sort(function sortHexView(left, right) {
        return left.start - right.start;
    });

    return this.uasset;
};

// region Decode Blueprints

/**
 * Decode the graph and node export layout of a Blueprint.
 *
 * @function ReaderUasset#decodeBlueprint
 * @returns {object} Blueprint graph and node export references
 * @public
 */
/* eslint-disable-next-line max-statements */
ReaderUasset.prototype.decodeBlueprint = function decodeBlueprint() {
    /** @type {Array} */
    var exportClasses = [];
    /** @type {Array} */
    var graphs = [];
    /** @type {number} */
    var idx = 0;
    /** @type {number} */
    var idxNode;
    /** @type {number} */
    var idxPin;
    /** @type {object} */
    var exp;
    /** @type {object} */
    var graph;
    /** @type {object} */
    var node;
    /** @type {object} */
    var pin;
    /** @type {number} */
    var packageIndex;
    /** @type {string} */
    var blueprintName = "";
    /** @type {Array} */
    var nodeProperties;
    /** @type {Array} */
    var pins;
    /** @type {object} */
    var pinArray;

    for (; idx < this.uasset.exports.length; ++idx) {
        exp = this.uasset.exports[idx];
        packageIndex = exp.classIndex;

        if (packageIndex > 0) {
            exportClasses[idx] = exportClasses[packageIndex - 1] || "";
        } else if (packageIndex < 0) {
            exp = this.uasset.imports.Imports[-packageIndex - 1];
            if (exp) {
                exportClasses[idx] = exp.objectName;
            } else {
                exportClasses[idx] = "";
            }
        } else {
            exportClasses[idx] = "";
        }

        if (exportClasses[idx] === "Blueprint") {
            blueprintName = this.uasset.exports[idx].objectName;
        }
    }

    for (idx = 0; idx < this.uasset.exports.length; ++idx) {
        exp = this.uasset.exports[idx];
        if (exportClasses[idx] !== "EdGraph") {
            continue;
        }

        graph = {
            name       : exp.objectName,
            exportIndex: idx + 1,
            nodes      : []
        };

        for (idxNode = 0; idxNode < this.uasset.exports.length; ++idxNode) {
            node = this.uasset.exports[idxNode];
            if (node.outerIndex !== idx + 1 || exportClasses[idxNode].indexOf("K2Node_") !== 0) {
                continue;
            }

            nodeProperties = this.decodeExportProperties(idxNode + 1);
            pins = [];
            pinArray = nodeProperties.find(function findPinArray(property) {
                return property.name === "Pins";
            });

            if (pinArray && Array.isArray(pinArray.value)) {
                for (idxPin = 0; idxPin < pinArray.value.length; ++idxPin) {
                    packageIndex = pinArray.value[idxPin].packageIndex;
                    if (packageIndex > 0 && exportClasses[packageIndex - 1] === "EdGraphPin") {
                        pins.push(this.decodeBlueprintPin(packageIndex));
                    }
                }
            }

            if (pins.length === 0) {
                for (packageIndex = 0; packageIndex < this.uasset.exports.length; ++packageIndex) {
                    pin = this.uasset.exports[packageIndex];
                    if (pin.outerIndex === idxNode + 1 && exportClasses[packageIndex] === "EdGraphPin") {
                        pins.push(this.decodeBlueprintPin(packageIndex + 1));
                    }
                }
            }

            if (pins.length === 0) {
                pins = this.decodeCustomBlueprintPins(idxNode + 1);
            }

            graph.nodes.push({
                name        : node.objectName,
                className   : exportClasses[idxNode],
                exportIndex : idxNode + 1,
                serialOffset: Number(node.serialOffset),
                serialSize  : Number(node.serialSize),
                properties  : nodeProperties,
                pins        : pins
            });
        }

        graphs.push(graph);
    }

    this.resolveCustomBlueprintPinLinks(graphs);

    return {
        name  : blueprintName,
        graphs: graphs
    };
};

/**
 * Decode tagged properties from an export's serialized data.
 *
 * @function ReaderUasset#decodeExportProperties
 * @param {number} exportIndex - one-based export index
 * @returns {Array} decoded property tags
 * @public
 */
ReaderUasset.prototype.decodeExportProperties = function decodeExportProperties(exportIndex) {
    var exp = this.uasset.exports[exportIndex - 1];

    if (!exp) {
        return [];
    }

    return this.decodePropertyRange(Number(exp.serialOffset), Number(exp.serialSize));
};

/**
 * Decode tagged properties from a serialized byte range.
 *
 * @function ReaderUasset#decodePropertyRange
 * @param {number} startOffset  - byte offset of the property range
 * @param {number} propertySize - number of bytes in the property range
 * @returns {Array} decoded property tags
 * @private
 */
/* eslint-disable max-lines-per-function,complexity,max-statements,no-ternary,operator-assignment */
ReaderUasset.prototype.decodePropertyRange = function decodePropertyRange(startOffset, propertySize) {
    /** @type {object} */
    var that = this;
    /** @type {DataView} */
    var view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
    /** @type {number} */
    var offset;
    /** @type {number} */
    var end;
    /** @type {number} */
    var tagSize;
    /** @type {number} */
    var valueEnd;
    /** @type {number} */
    var tagStart;
    /** @type {number} */
    var arrayCount;
    /** @type {number} */
    var idx;
    /** @type {number} */
    var nameIndex;
    /** @type {number} */
    var nameNumber;
    /** @type {number} */
    var reference;
    /** @type {string} */
    var propertyName;
    /** @type {string} */
    var propertyType;
    /** @type {string} */
    var structName;
    /** @type {object} */
    var tag;
    /** @type {Array} */
    var tags = [];
    /** @type {Array} */
    var values;
    /** @type {number} */
    var minimumPinTypeSize = 9;

    if (startOffset < 0 || propertySize <= 0 || startOffset + propertySize > this.bytes.length) {
        return tags;
    }

    offset = startOffset;
    end = startOffset + propertySize;

    /**
     * Read a packed FName from the current offset.
     *
     * @returns {string} resolved name
     */
    function readName() {
        var name = "";

        if (offset + 8 > end) {
            return name;
        }

        nameIndex = view.getUint32(offset, that.useLittleEndian);
        nameNumber = view.getUint32(offset + 4, that.useLittleEndian);
        name = that.resolveFName((BigInt(nameNumber) * BigInt("4294967296")) + BigInt(nameIndex));
        offset = offset + 8;

        return name;
    }

    /**
     * Resolve a package index into an object reference.
     *
     * @param {number} value - package index
     * @returns {object} object reference data
     */
    function readObjectReference(value) {
        var resolved;
        var targetName = "";
        var targetClass = "";

        if (value > 0) {
            resolved = that.uasset.exports[value - 1];
            if (resolved) {
                targetClass = that.resolveObjectClass(resolved);
                targetName = resolved.objectName;
            }
        } else if (value < 0) {
            resolved = that.uasset.imports.Imports[-value - 1];
            if (resolved) {
                targetClass = resolved.className;
                targetName = resolved.objectName;
            }
        }

        return {
            packageIndex: value,
            name        : targetName,
            className   : targetClass
        };
    }

    /**
     * Convert a byte range to a hexadecimal string.
     *
     * @param {number} start - start position
     * @param {number} stop  - stop position
     * @returns {string} hexadecimal bytes
     */
    function rawBytes(start, stop) {
        var raw = [];
        var rawIndex = start;

        for (; rawIndex < stop; ++rawIndex) {
            raw.push(view.getUint8(rawIndex).toString(16).padStart(2, "0"));
        }

        return raw.join("");
    }

    /**
     * Decode an FString value.
     *
     * @param {number} start - start position
     * @param {number} stop  - stop position
     * @returns {string} decoded string
     */
    function decodeString(start, stop) {
        var length = view.getInt32(start, that.useLittleEndian);
        var stringStart = start + 4;
        var stringLength = Math.abs(length);
        var stringEnd = Math.min(stop, stringStart + (stringLength * (length < 0 ? 2 : 1)));
        var decoderEncoding = "utf-8";
        var decoder;
        var decoded;

        if (length === 0 || stringStart > stop) {
            return "";
        }

        if (length < 0) {
            decoderEncoding = "utf-16le";
        }

        decoder = new TextDecoder(decoderEncoding);

        decoded = decoder.decode(that.bytes.subarray(stringStart, stringEnd));
        if (decoded.charCodeAt(decoded.length - 1) === 0) {
            decoded = decoded.slice(0, -1);
        }

        return decoded;
    }

    while (offset + 8 <= end) {
        tagStart = offset;
        propertyName = readName();
        if (!propertyName || propertyName === "None") {
            break;
        }

        propertyType = readName();
        if (offset + 8 > end) {
            break;
        }

        tagSize = view.getInt32(offset, this.useLittleEndian);
        offset = offset + 4;
        tag = {
            name       : propertyName,
            type       : propertyType,
            size       : tagSize,
            arrayIndex : view.getInt32(offset, this.useLittleEndian),
            startOffset: tagStart
        };
        offset = offset + 4;

        if (propertyType === "BoolProperty") {
            tag.boolValue = view.getUint8(offset) !== 0;
            offset = offset + 1;
        } else if (propertyType === "StructProperty") {
            structName = readName();
            tag.structName = structName;
            if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_STRUCT_GUID_IN_PROPERTY_TAG.value) {
                tag.structGuid = rawBytes(offset, offset + 16);
                offset = offset + 16;
            }
        } else if (propertyType === "ArrayProperty" && this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VAR_UE4_ARRAY_PROPERTY_INNER_TAGS.value) {
            tag.innerType = readName();
        } else if (propertyType === "ByteProperty" || propertyType === "EnumProperty") {
            tag.enumName = readName();
        }

        if (this.uasset.header.FileVersionUE4 >= EUnrealEngineObjectUE4Version.VER_UE4_PROPERTY_GUID_IN_PROPERTY_TAG.value) {
            tag.hasPropertyGuid = view.getUint8(offset) !== 0;
            offset = offset + 1;
            if (tag.hasPropertyGuid) {
                tag.propertyGuid = rawBytes(offset, offset + 16);
                offset = offset + 16;
            }
        }

        if (tagSize < 0 || offset + tagSize > end) {
            tag.rawValue = "";
            tags.push(tag);
            break;
        }

        valueEnd = offset + tagSize;
        tag.valueOffset = offset;
        tag.endOffset = valueEnd;
        if (propertyType === "BoolProperty") {
            tag.value = tag.boolValue;
        } else if (propertyType === "IntProperty" && tagSize >= 4) {
            tag.value = view.getInt32(offset, this.useLittleEndian);
        } else if (propertyType === "FloatProperty" && tagSize >= 4) {
            tag.value = view.getFloat32(offset, this.useLittleEndian);
        } else if (propertyType === "Int64Property" && tagSize >= 8) {
            tag.value = view.getBigInt64(offset, this.useLittleEndian).toString();
        } else if ((propertyType === "ByteProperty" || propertyType === "EnumProperty") && tagSize === 8) {
            nameIndex = view.getUint32(offset, this.useLittleEndian);
            nameNumber = view.getUint32(offset + 4, this.useLittleEndian);
            tag.value = this.resolveFName((BigInt(nameNumber) * BigInt("4294967296")) + BigInt(nameIndex));
        } else if (propertyType === "ByteProperty" && tagSize >= 1) {
            if (tagSize === 8) {
                nameIndex = view.getUint32(offset, this.useLittleEndian);
                nameNumber = view.getUint32(offset + 4, this.useLittleEndian);
                tag.value = this.resolveFName((BigInt(nameNumber) * BigInt("4294967296")) + BigInt(nameIndex));
            } else {
                tag.value = view.getUint8(offset);
            }
        } else if (propertyType === "NameProperty" && tagSize >= 8) {
            nameIndex = view.getUint32(offset, that.useLittleEndian);
            nameNumber = view.getUint32(offset + 4, that.useLittleEndian);
            tag.value = that.resolveFName((BigInt(nameNumber) * BigInt("4294967296")) + BigInt(nameIndex));
        } else if (["ObjectProperty", "ClassProperty", "InterfaceProperty", "WeakObjectProperty"].indexOf(propertyType) !== -1 && tagSize >= 4) {
            reference = view.getInt32(offset, this.useLittleEndian);
            tag.value = readObjectReference(reference);
        } else if (propertyType === "StrProperty" && tagSize >= 4) {
            tag.value = decodeString(offset, valueEnd);
        } else if (propertyType === "ArrayProperty" && tagSize >= 4) {
            arrayCount = view.getInt32(offset, this.useLittleEndian);
            values = [];
            offset = offset + 4;
            if (arrayCount >= 0 && arrayCount <= tagSize) {
                for (idx = 0; idx < arrayCount && offset < valueEnd; ++idx) {
                    if (["ObjectProperty", "ClassProperty", "InterfaceProperty"].indexOf(tag.innerType) !== -1 && offset + 4 <= valueEnd) {
                        values.push(readObjectReference(view.getInt32(offset, this.useLittleEndian)));
                        offset += 4;
                    } else if (tag.innerType === "NameProperty" && offset + 8 <= valueEnd) {
                        nameIndex = view.getUint32(offset, this.useLittleEndian);
                        nameNumber = view.getUint32(offset + 4, this.useLittleEndian);
                        values.push(that.resolveFName((BigInt(nameNumber) * BigInt("4294967296")) + BigInt(nameIndex)));
                        offset = offset + 8;
                    } else if (tag.innerType === "IntProperty" && offset + 4 <= valueEnd) {
                        values.push(view.getInt32(offset, this.useLittleEndian));
                        offset = offset + 4;
                    } else {
                        break;
                    }
                }
            }

            tag.value = values;
            offset = valueEnd;
        } else if (propertyType === "StructProperty" && tag.structName === "EdGraphPinType" && tagSize >= minimumPinTypeSize) {
            arrayCount = view.getInt32(offset, this.useLittleEndian);
            nameIndex = offset + 4 + arrayCount;
            if (arrayCount > 0 && nameIndex + 12 <= valueEnd) {
                tag.value = {
                    category      : decodeString(offset, valueEnd),
                    additionalData: rawBytes(offset + 4 + arrayCount, valueEnd)
                };
                tag.rawValue = rawBytes(offset, valueEnd);
            } else {
                tag.rawValue = rawBytes(offset, valueEnd);
            }
        } else if (propertyType === "StructProperty" && tag.structName === "MemberReference") {
            tag.value = this.decodePropertyRange(offset, tagSize);
            tag.rawValue = rawBytes(offset, valueEnd);
        } else {
            tag.rawValue = rawBytes(offset, valueEnd);
        }

        tags.push(tag);
        offset = valueEnd;
    }

    return tags;
};
/* eslint-enable max-lines-per-function,complexity,max-statements,no-ternary,operator-assignment */

/**
 * Resolve an export's class name.
 *
 * @function ReaderUasset#resolveObjectClass
 * @param {object} exp - export entry
 * @returns {string} class name
 * @private
 */
ReaderUasset.prototype.resolveObjectClass = function resolveObjectClass(exp) {
    var classIndex = exp.classIndex;
    var classExp;

    if (classIndex > 0) {
        classExp = this.uasset.exports[classIndex - 1];
        if (classExp) {
            return this.resolveObjectClass(classExp);
        }

        return "";
    }

    if (classIndex < 0) {
        classExp = this.uasset.imports.Imports[-classIndex - 1];
        if (classExp) {
            return classExp.objectName;
        }

        return "";
    }

    return "";
};

/**
 * Decode the custom serialized pin array used by later UE4 packages.
 *
 * @function ReaderUasset#decodeCustomBlueprintPins
 * @param {number} exportIndex - one-based node export index
 * @returns {Array} custom pin data
 * @private
 */
/* eslint-disable max-lines-per-function,complexity,max-statements,operator-assignment,no-magic-numbers */
ReaderUasset.prototype.decodeCustomBlueprintPins = function decodeCustomBlueprintPins(exportIndex) {
    /** @type {object} */
    var exp = this.uasset.exports[exportIndex - 1];
    /** @type {Array} */
    var properties = this.decodeExportProperties(exportIndex);
    /** @type {object} */
    var view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
    /** @type {Array} */
    var pins = [];
    /** @type {number} */
    var offset;
    /** @type {number} */
    var end;
    /** @type {number} */
    var count;
    /** @type {number} */
    var cursor;
    /** @type {number} */
    var nextStart;
    /** @type {number} */
    var nameOffset;
    /** @type {number} */
    var categoryOffset;
    /** @type {number} */
    var nameIndex;
    /** @type {number} */
    var nameNumber;
    /** @type {number} */
    var categoryObjectIndex;
    /** @type {number} */
    var idx;
    /** @type {number} */
    var byteIndex;
    /** @type {number} */
    var guidByte;
    /** @type {boolean} */
    var equal;
    /** @type {string} */
    var name;
    /** @type {string} */
    var category;
    /** @type {string} */
    var subCategory;
    /** @type {string} */
    var guid;
    /** @type {string} */
    var categoryObjectName;
    /** @type {object} */
    var pin;
    /** @type {Array} */
    var categories = ["exec", "bool", "byte", "class", "delegate", "double", "float", "int", "int64", "name", "object", "real", "string", "struct", "text", "interface", "softobject", "softclass", "wildcard", "fieldpath", "enum"];
    if (!exp || properties.length === 0) {
        return pins;
    }

    offset = properties[properties.length - 1].endOffset + 8;
    end = Number(exp.serialOffset) + Number(exp.serialSize);
    if (offset + 8 > end || view.getInt32(offset, this.useLittleEndian) !== 0) {
        return pins;
    }

    count = view.getInt32(offset + 4, this.useLittleEndian);
    if (count <= 0 || count > 1024) {
        return pins;
    }

    cursor = offset + 8;
    for (idx = 0; idx < count && cursor + 36 <= end; ++idx) {
        nextStart = cursor;
        while (nextStart + 36 <= end) {
            equal = view.getInt32(nextStart - 8, this.useLittleEndian) === 0 &&
                view.getInt32(nextStart - 4, this.useLittleEndian) === exportIndex;
            for (byteIndex = 0; equal && byteIndex < 16; ++byteIndex) {
                if (view.getUint8(nextStart + byteIndex) !== view.getUint8(nextStart + 20 + byteIndex)) {
                    equal = false;
                }
            }

            if (equal) {
                nameIndex = view.getUint32(nextStart + 36, this.useLittleEndian);
                nameNumber = view.getUint32(nextStart + 40, this.useLittleEndian);
                if (nameIndex < this.uasset.names.length && nameNumber === 0) {
                    break;
                }
            }

            nextStart += 1;
        }

        if (nextStart + 44 > end) {
            break;
        }

        nameOffset = nextStart + 36;
        nameIndex = view.getUint32(nameOffset, this.useLittleEndian);
        nameNumber = view.getUint32(nameOffset + 4, this.useLittleEndian);
        name = this.resolveFName((BigInt(nameNumber) * BigInt("4294967296")) + BigInt(nameIndex));
        guid = "";
        for (byteIndex = 0; byteIndex < 4; ++byteIndex) {
            for (guidByte = 3; guidByte >= 0; --guidByte) {
                guid += view.getUint8(nextStart + (byteIndex * 4) + guidByte).toString(16).padStart(2, "0");
            }
        }
        guid = guid.toUpperCase();

        category = "";
        subCategory = "";
        categoryOffset = nameOffset + 8;
        while (categoryOffset + 20 <= end && categoryOffset < nextStart + 512) {
            nameIndex = view.getUint32(categoryOffset, this.useLittleEndian);
            nameNumber = view.getUint32(categoryOffset + 4, this.useLittleEndian);
            if (nameNumber === 0 && nameIndex < this.uasset.names.length && categories.indexOf(this.uasset.names[nameIndex].Name) !== -1) {
                category = this.uasset.names[nameIndex].Name;
                subCategory = this.resolveFName((BigInt(view.getUint32(categoryOffset + 12, this.useLittleEndian)) * BigInt("4294967296")) + BigInt(view.getUint32(categoryOffset + 8, this.useLittleEndian)));
                categoryObjectIndex = view.getInt32(categoryOffset + 16, this.useLittleEndian);
                categoryObjectName = "";
                if (categoryObjectIndex > 0 && this.uasset.exports[categoryObjectIndex - 1]) {
                    categoryObjectName = this.uasset.exports[categoryObjectIndex - 1].objectName;
                } else if (categoryObjectIndex < 0 && this.uasset.imports.Imports[-categoryObjectIndex - 1]) {
                    categoryObjectName = this.uasset.imports.Imports[-categoryObjectIndex - 1].objectName;
                }
                break;
            }

            categoryOffset += 1;
        }

        pin = {
            pinId                     : guid,
            nodeExportIndex: exportIndex,
            name                       : name,
            direction                  : "input",
            tooltip                    : "",
            type                       : {
                category         : category,
                subCategory      : subCategory,
                subCategoryObject: {packageIndex: categoryObjectIndex, name: categoryObjectName}
            },
            defaultValue             : "",
            autogeneratedDefaultValue: "",
            linkedTo                 : [],
            properties               : [],
            recordStart              : nextStart - 8
        };
        if (categoryOffset > 0 && view.getUint8(categoryOffset - 1) === 1) {
            pin.direction = "output";
        }

        pins.push(pin);
        cursor = nextStart + 44;
    }

    for (idx = 0; idx < pins.length; ++idx) {
        if (idx + 1 < pins.length) {
            pins[idx].recordEnd = pins[idx + 1].recordStart;
        } else {
            pins[idx].recordEnd = end;
        }
    }

    return pins;
};
/* eslint-enable max-lines-per-function,complexity,max-statements,operator-assignment,no-magic-numbers */

/**
 * Decode an EdGraphPin export.
 *
 * @function ReaderUasset#decodeBlueprintPin
 * @param {number} exportIndex - one-based export index
 * @returns {object} decoded pin data
 * @private
 */
ReaderUasset.prototype.decodeBlueprintPin = function decodeBlueprintPin(exportIndex) {
    /** @type {Array} */
    var properties = this.decodeExportProperties(exportIndex);
    /** @type {object} */
    var property;
    /** @type {object} */
    var pin = {
        exportIndex              : exportIndex,
        name                     : "",
        direction                : "input",
        tooltip                  : "",
        type                     : "",
        defaultValue             : "",
        autogeneratedDefaultValue: "",
        linkedTo                 : [],
        properties               : properties
    };
    /** @type {number} */
    var idx = 0;

    for (; idx < properties.length; ++idx) {
        property = properties[idx];
        if (property.name === "PinName") {
            pin.name = property.value;
        } else if (property.name === "Direction") {
            pin.direction = property.value;
        } else if (property.name === "PinType") {
            if (property.value) {
                pin.type = property.value;
            } else if (property.rawValue) {
                pin.type = property.rawValue;
            }
        } else if (property.name === "DefaultValue") {
            pin.defaultValue = property.value;
        } else if (property.name === "AutogeneratedDefaultValue") {
            pin.autogeneratedDefaultValue = property.value;
        } else if (property.name === "PinToolTip") {
            pin.tooltip = property.value;
        } else if (property.name === "LinkedTo" && Array.isArray(property.value)) {
            pin.linkedTo = property.value.map(function mapLink(link) {
                var target = {exportIndex: 0, name: link.name};

                if (link.packageIndex > 0) {
                    target.exportIndex = link.packageIndex;
                }

                return target;
            });
        }
    }

    return pin;
};

/**
 * Resolve custom pin links by matching serialized pin GUIDs.
 *
 * @function ReaderUasset#resolveCustomBlueprintPinLinks
 * @param {Array} graphs - decoded Blueprint graphs
 * @returns {undefined}
 * @private
 */
/* eslint-disable no-magic-numbers */
ReaderUasset.prototype.resolveCustomBlueprintPinLinks = function resolveCustomBlueprintPinLinks(graphs) {
    /** @type {Array} */
    var pins = [];
    /** @type {object} */
    var pinsByGuid = Object.create(null);
    /** @type {object} */
    var linkedGuids;
    /** @type {number} */
    var idxGraph = 0;
    /** @type {number} */
    var idxNode;
    /** @type {number} */
    var idxPin;
    /** @type {number} */
    /** @type {number} */
    var byteOffset;
    /** @type {number} */
    var rawByte;
    /** @type {string} */
    var recordHex;
    /** @type {string} */
    var rawGuid;
    /** @type {object} */
    var pin;
    /** @type {object} */
    var target;

    /**
     * Convert a display GUID to the byte order used in the package.
     *
     * @param {string} value - display GUID
     * @returns {string} package byte order
     */
    function guidToRaw(value) {
        var group = 0;
        var byte;
        var raw = "";

        for (; group < 4; ++group) {
            for (byte = 3; byte >= 0; --byte) {
                raw = raw + value.slice((group * 8) + (byte * 2), (group * 8) + (byte * 2) + 2);
            }
        }

        return raw.toLowerCase();
    }

    for (; idxGraph < graphs.length; ++idxGraph) {
        for (idxNode = 0; idxNode < graphs[idxGraph].nodes.length; ++idxNode) {
            for (idxPin = 0; idxPin < graphs[idxGraph].nodes[idxNode].pins.length; ++idxPin) {
                pin = graphs[idxGraph].nodes[idxNode].pins[idxPin];
                if (pin.recordStart !== undefined) {
                    pins.push(pin);
                    pinsByGuid[guidToRaw(pin.pinId)] = pin;
                }
            }
        }
    }

    for (idxPin = 0; idxPin < pins.length; ++idxPin) {
        pin = pins[idxPin];
        recordHex = "";
        linkedGuids = Object.create(null);
        for (byteOffset = pin.recordStart; byteOffset < pin.recordEnd; ++byteOffset) {
            rawByte = this.bytes[byteOffset].toString(16).padStart(2, "0");
            recordHex = recordHex + rawByte;
        }

        for (byteOffset = 0; byteOffset + 32 <= recordHex.length; byteOffset = byteOffset + 2) {
            rawGuid = recordHex.slice(byteOffset, byteOffset + 32);
            target = pinsByGuid[rawGuid];
            if (target && target.pinId !== pin.pinId && !linkedGuids[rawGuid]) {
                pin.linkedTo.push({
                    pinId          : target.pinId,
                    nodeExportIndex: target.nodeExportIndex,
                    name           : target.name
                });
                linkedGuids[rawGuid] = true;
            }
        }
    }

    for (idxPin = 0; idxPin < pins.length; ++idxPin) {
        delete pins[idxPin].recordStart;
        delete pins[idxPin].recordEnd;
    }
};
/* eslint-enable no-magic-numbers */

// endregion

// Freeze prototype for security issue about prototype pollution.
Object.freeze(ReaderUasset.prototype);
Object.freeze(ReaderUasset);

window.blueprintUE.uasset.ReaderUasset = ReaderUasset;
