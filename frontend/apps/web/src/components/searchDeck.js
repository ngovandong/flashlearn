import { styled } from "@mui/material/styles";
import InputBase from "@mui/material/InputBase";
import SearchIcon from "@mui/icons-material/Search";
import { CircularProgress, List, ListItemText } from "@mui/material";
import React, { useEffect, useState } from "react";
import { deckService } from "@api-services/deckService";
import { getFirstError } from "@utils/errorHandler";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";

const Search = styled("div")(({ theme }) => ({
  position: "relative",
  borderRadius: theme.shape.borderRadius,
  backgroundColor: "var(--fl-bg)",
  marginLeft: 0,
  marginRight: 0,
  width: "100%",
  [theme.breakpoints.up("sm")]: {
    marginLeft: 0,
    marginRight: 0,
    width: "100%",
  },
}));

const SearchIconWrapper = styled("div")(({ theme }) => ({
  padding: theme.spacing(0, 2),
  height: "100%",
  position: "absolute",
  pointerEvents: "none",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "var(--fl-text-minor)",
}));

const StyledInputBase = styled(InputBase)(({ theme }) => ({
  color: "inherit",
  width: "100%",
  "& .MuiInputBase-input": {
    padding: theme.spacing(1, 1, 1, 0),
    // vertical padding + font size from searchIcon
    paddingLeft: `calc(1em + ${theme.spacing(4)})`,
    width: "100%",
    maxWidth: "100%",
    minWidth: 0,
    "::placeholder": {
      color: "var(--fl-text-minor)",
    },
    "&:focus": {
      border: "0.5px solid var(--fl-text-minor)",
      borderRadius: theme.shape.borderRadius,
    },
  },
}));

const ItemContainer = styled(List)({
  backgroundColor: "var(--fl-surface)",
  backdropFilter: "var(--fl-glass-backdrop, none)",
  WebkitBackdropFilter: "var(--fl-glass-backdrop, none)",
  boxShadow: "var(--fl-shadow)",
  border: "1px solid var(--fl-border)",
  borderRadius: "4px",
  padding: "0.5rem",
  position: "absolute",
  top: "calc(100% + 0.5rem)",
  right: 0,
  // At least as wide as the old fixed 30ch dropdown, even when the navbar
  // search box itself is narrow; never wider than the viewport.
  width: "max(30ch, 100%)",
  maxWidth: "calc(100vw - 1rem)",
  overflow: "auto",
  maxHeight: "16rem",
  "&::-webkit-scrollbar": {
    width: "0.5rem",
  },
  "&::-webkit-scrollbar-track": {
    backgroundColor: "var(--fl-surface-2)",
    borderRadius: "0.5rem",
  },
  "&::-webkit-scrollbar-thumb": {
    backgroundColor: "var(--fl-primary)",
    borderRadius: "0.5rem",
  },
  "&.loading": {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    opacity: 0.8,
    height: "260px",
  },
});

const Item = styled(Link)({
  display: "block",
  padding: ".25rem .5rem",
  textDecoration: "none",
  backgroundColor: "transparent",
  marginTop: "2px",
  marginBottom: "2px",
  borderRadius: "4px",
  "&:hover": {
    backgroundColor: "var(--fl-surface-2)",
    cursor: "pointer",
  },
});

const ItemText = styled(ListItemText)({
  color: "var(--fl-text)",
});

function ItemList({ items, loading, setIsFocus }) {
  return (
    <ItemContainer className={`${loading ? "loading" : ""}`}>
      {loading && <CircularProgress color="blue" />}
      {!loading &&
        items.length !== 0 &&
        items.map((item) => (
          <Item
            key={item.id}
            to={`deck/${item.id}`}
            onClick={(e) => {
              setIsFocus(false);
            }}
          >
            <ItemText primary={item.name} />
          </Item>
        ))}
      {!loading && items.length === 0 && <div>No matching decks</div>}
    </ItemContainer>
  );
}
function SearchDeckInput() {
  const [searchValue, setSearchValue] = useState("");
  const [isFocus, setIsFocus] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filteredItems, setFilteredItems] = useState([]);

  const handleSearch = async () => {
    try {
      const res = await deckService.searchDeck(searchValue);
      if (!res.error) {
        setFilteredItems(res.data);
      } else {
        const errorMessage = getFirstError(res.error);
        toast.error(errorMessage);
      }
    } catch (error) {
      toast.error("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchValue !== "") {
      const debounceTimer = setTimeout(handleSearch, 800); // 800ms delay before calling the filter function

      return () => {
        clearTimeout(debounceTimer);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue]);

  const handleSearchChange = (event) => {
    setSearchValue(event.target.value);
    if (event.target.value !== "") {
      setLoading(true);
    } else {
      setFilteredItems([]);
      setLoading(false);
    }
  };

  return (
    <>
      <Search
        onBlur={() => {
          setSearchValue("");
          setTimeout(() => setIsFocus(false), 200);
        }}
      >
        <SearchIconWrapper>
          <SearchIcon />
        </SearchIconWrapper>
        <StyledInputBase
          placeholder="Search public decks"
          onChange={handleSearchChange}
          value={searchValue}
          onFocus={() => setIsFocus(true)}
        />
        {isFocus && (
          <ItemList
            setIsFocus={setIsFocus}
            items={filteredItems}
            loading={loading}
          />
        )}
      </Search>
    </>
  );
}

export default SearchDeckInput;
